const AuditLog = require("../models/audit-log-model");

/** Records a privileged action. Failures are logged, never thrown. */
const audit = async (req, action, targetType, targetId, meta) => {
  try {
    await AuditLog.create({ actor: req.userId, action, targetType, targetId, meta, ip: req.ip });
  } catch (err) {
    console.error("Audit log failed:", err.message);
  }
};

module.exports = audit;
