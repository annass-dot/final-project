const express = require("express");
const {
  createReport,
  getAllReports,
  updateReportStatus,
  deleteReport,
} = require("../controllers/report-controllers");
const authenticateMiddleware = require("../middleware/authenticate-middleware");
const authorizeMiddleware = require("../middleware/authorize-middleware");

const router = express.Router();

router.use(authenticateMiddleware);

router.post("/", createReport);
router.get("/", authorizeMiddleware("admin"), getAllReports);
router.patch("/:id", authorizeMiddleware("admin"), updateReportStatus);
router.delete("/:id", authorizeMiddleware("admin"), deleteReport);

module.exports = router;
