const express = require("express");
const {
  addFavorite,
  getFavorites,
  removeFavorite,
  getMe,
  updateMe,
  getAllUsers,
  deleteUser,
} = require("../controllers/user-controllers");
const authenticateMiddleware = require("../middleware/authenticate-middleware");
const authorizeMiddleware = require("../middleware/authorize-middleware");
const { uploadUserImage } = require("../middleware/multer-middleware");

const router = express.Router();

router.use(authenticateMiddleware);

router.get("/me", getMe);
router.patch("/me", uploadUserImage, updateMe);

router.post("/favorites", addFavorite);
router.get("/favorites", getFavorites);
router.delete("/favorites/:carId", removeFavorite);

router.get("/", authorizeMiddleware("admin"), getAllUsers);
router.delete("/:id", authorizeMiddleware("admin"), deleteUser);

module.exports = router;
