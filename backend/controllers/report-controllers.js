const Report = require("../models/report-model");
const Car = require("../models/car-model");

const createReport = async (req, res) => {
  try {
    const { car, reason } = req.body;

    if (!car || !reason) {
      return res.status(400).json({
        status: "fail",
        message: "car and reason are required",
        data: null,
      });
    }

    const carExists = await Car.findById(car);

    if (!carExists) {
      return res.status(404).json({
        status: "fail",
        message: "Car not found",
        data: null,
      });
    }

    const report = await Report.create({
      car,
      reason,
      reportedBy: req.userId,
    });

    res.status(201).json({
      status: "success",
      message: "Report submitted successfully",
      data: report,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const getAllReports = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;

    const reports = await Report.find(filter)
      .sort("-createdAt")
      .populate("car", "title brand model")
      .populate("reportedBy", "firstName lastName email");

    res.status(200).json({
      status: "success",
      message: "Reports retrieved successfully",
      data: reports,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const updateReportStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["pending", "resolved"].includes(status)) {
      return res.status(400).json({
        status: "fail",
        message: "A valid status is required",
        data: null,
      });
    }

    const report = await Report.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!report) {
      return res.status(404).json({
        status: "fail",
        message: "Report not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Report updated successfully",
      data: report,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

const deleteReport = async (req, res) => {
  try {
    const report = await Report.findByIdAndDelete(req.params.id);

    if (!report) {
      return res.status(404).json({
        status: "fail",
        message: "Report not found",
        data: null,
      });
    }

    res.status(200).json({
      status: "success",
      message: "Report dismissed successfully",
      data: null,
    });
  } catch (error) {
    res.status(400).json({
      status: "fail",
      message: error.message,
      data: null,
    });
  }
};

module.exports = { createReport, getAllReports, updateReportStatus, deleteReport };
