const express = require("express");
const { signup, signin, refresh, logout } = require("../controllers/auth-controllers");
const { uploadUserImage } = require("../middleware/upload-middleware");
const sanitize = require("../middleware/sanitize-middleware");
const { authLimiter } = require("../middleware/rate-limit-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.post("/signup", authLimiter, uploadUserImage, sanitize, v.signup, signup);
router.post("/signin", authLimiter, v.signin, signin);
router.post("/refresh", authLimiter, refresh);
router.post("/logout", logout);

module.exports = router;
