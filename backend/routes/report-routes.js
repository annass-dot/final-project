const express = require("express");
const c = require("../controllers/report-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const authorize = require("../middleware/authorize-middleware");
const { STAFF } = require("../middleware/authorize-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.post("/", v.report, c.createReport);
router.get("/", authorize(...STAFF), v.listQuery, c.getAllReports);
router.patch("/:id", authorize(...STAFF), v.reportStatus, c.updateReportStatus);
router.delete("/:id", authorize(...STAFF), v.idParam, c.deleteReport);

module.exports = router;
