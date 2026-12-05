const express = require("express");
const c = require("../controllers/review-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const v = require("../middleware/validators");

const router = express.Router();

router.post("/", authenticate, v.review, c.createReview);
router.delete("/:id", authenticate, v.idParam, c.deleteReview);

module.exports = router;
