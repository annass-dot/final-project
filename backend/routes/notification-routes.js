const express = require("express");
const c = require("../controllers/notification-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.use(authenticate);

router.get("/", v.listQuery, c.getMyNotifications);
router.patch("/read-all", c.markAllRead);
router.patch("/:id/read", v.idParam, c.markRead);

module.exports = router;
