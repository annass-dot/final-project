const express = require("express");
const c = require("../controllers/user-controllers");
const { getSellerReviews } = require("../controllers/review-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const authorize = require("../middleware/authorize-middleware");
const { uploadUserImage } = require("../middleware/upload-middleware");
const sanitize = require("../middleware/sanitize-middleware");
const v = require("../middleware/validators");

const router = express.Router();

// public
router.get("/:sellerId/reviews", v.objectId("sellerId"), getSellerReviews);

router.use(authenticate);

router.get("/me", c.getMe);
router.patch("/me", uploadUserImage, sanitize, v.profile, c.updateMe);

router.post("/favorites", v.favorite, c.addFavorite);
router.get("/favorites", c.getFavorites);
router.delete("/favorites/:carId", v.objectId("carId"), c.removeFavorite);

// admin only
router.get("/", authorize("admin"), v.listQuery, c.getAllUsers);
router.patch("/:id/role", authorize("admin"), v.role, c.updateUserRole);
router.patch("/:id/active", authorize("admin"), v.active, c.setUserActive);
router.delete("/:id", authorize("admin"), v.idParam, c.deleteUser);

module.exports = router;
