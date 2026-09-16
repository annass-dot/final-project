const express = require("express");
const { signup, signin } = require("../controllers/auth-controllers");
const { uploadUserImage } = require("../middleware/multer-middleware");

const router = express.Router();

router.post("/signup", uploadUserImage, signup);
router.post("/signin", signin);

module.exports = router;
