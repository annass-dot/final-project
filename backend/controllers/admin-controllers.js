const AuditLog = require("../models/audit-log-model");
const User = require("../models/user-model");
const respond = require("../utils/respond");
const { getPagination, paginationMeta } = require("../utils/query-builder");
const { getOverview } = require("../services/stats");
const { enqueue, stats: queueStats } = require("../jobs/queue");

/** Aggregated metrics for dashboard charts. */
const getStats = async (req, res) => {
  respond(res, 200, "Statistics retrieved", await getOverview());
};

/** Queues the platform report as a background job and returns immediately (202). */
const requestReport = async (req, res) => {
  const me = await User.findById(req.userId).select("email").lean();
  const jobId = enqueue("platform-report", { to: me?.email });
  respond(res, 202, "Report generation queued; it will be e-mailed to you shortly", { jobId });
};

const getJobs = async (req, res) => {
  respond(res, 200, "Background job status", queueStats());
};

const getAuditLogs = async (req, res) => {
  const filter = {};
  if (req.query.targetType) filter.targetType = String(req.query.targetType);
  const { page, limit, skip } = getPagination(req.query, 25, 100);
  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort("-createdAt").skip(skip).limit(limit).populate("actor", "firstName lastName role").lean(),
    AuditLog.countDocuments(filter),
  ]);
  respond(res, 200, "Audit log retrieved", { logs, pagination: paginationMeta(total, page, limit) });
};

module.exports = { getStats, requestReport, getJobs, getAuditLogs };
