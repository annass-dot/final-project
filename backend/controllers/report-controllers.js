const Report = require("../models/report-model");
const Car = require("../models/car-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { getPagination, paginationMeta } = require("../utils/query-builder");
const notify = require("../services/notify");
const audit = require("../services/audit");

const createReport = async (req, res) => {
  const { car, reason } = req.body;

  const target = await Car.findById(car).select("owner");
  if (!target) throw new AppError("Car not found", 404);
  if (target.owner.toString() === req.userId) throw new AppError("You cannot report your own listing", 400);
  if (await Report.exists({ car, reportedBy: req.userId })) {
    throw new AppError("You have already reported this listing", 409);
  }

  const report = await Report.create({ car, reason, reportedBy: req.userId });
  respond(res, 201, "Report submitted successfully", report);
};

/** Moderator/admin: paginated moderation queue. */
const getAllReports = async (req, res) => {
  const filter = {};
  if (["pending", "resolved"].includes(req.query.status)) filter.status = req.query.status;

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort("-createdAt")
      .skip(skip)
      .limit(limit)
      .populate("car", "title brand model status")
      .populate("reportedBy", "firstName lastName email")
      .populate("resolvedBy", "firstName lastName")
      .lean(),
    Report.countDocuments(filter),
  ]);

  respond(res, 200, "Reports retrieved successfully", { reports, pagination: paginationMeta(total, page, limit) });
};

const updateReportStatus = async (req, res) => {
  const { status } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) throw new AppError("Report not found", 404);

  report.status = status;
  report.resolvedBy = status === "resolved" ? req.userId : undefined;
  report.resolvedAt = status === "resolved" ? new Date() : undefined;
  await report.save();

  await audit(req, `report.${status}`, "Report", report._id);
  if (status === "resolved") {
    await notify(report.reportedBy, {
      type: "report-resolved",
      title: "Your report was reviewed",
      body: "Thank you. Our moderation team has reviewed the listing you reported.",
      link: `/cars/${report.car}`,
    });
  }

  respond(res, 200, "Report updated successfully", report);
};

const deleteReport = async (req, res) => {
  const report = await Report.findByIdAndDelete(req.params.id);
  if (!report) throw new AppError("Report not found", 404);
  await audit(req, "report.delete", "Report", report._id);
  respond(res, 200, "Report dismissed successfully");
};

module.exports = { createReport, getAllReports, updateReportStatus, deleteReport };
