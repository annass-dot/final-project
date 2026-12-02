const express = require("express");
const c = require("../controllers/admin-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const authorize = require("../middleware/authorize-middleware");
const { STAFF } = require("../middleware/authorize-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get("/stats", authorize(...STAFF), c.getStats);
router.post("/reports/platform", authorize("admin"), c.requestReport);
router.get("/jobs", authorize("admin"), c.getJobs);
router.get("/audit-logs", authorize("admin"), v.listQuery, c.getAuditLogs);

module.exports = router;
