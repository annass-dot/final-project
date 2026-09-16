const express = require("express");
const {
  getAllCars,
  getMyCars,
  getCarById,
  createCar,
  updateCar,
  updateCarStatus,
  deleteCar,
} = require("../controllers/car-controllers");
const authenticateMiddleware = require("../middleware/authenticate-middleware");
const authorizeMiddleware = require("../middleware/authorize-middleware");
const { uploadCarImages } = require("../middleware/multer-middleware");

const router = express.Router();

router.get("/", getAllCars);

router.get("/mine", authenticateMiddleware, authorizeMiddleware("user", "admin"), getMyCars);

router.get("/:id", getCarById);

router.post(
  "/",
  authenticateMiddleware,
  authorizeMiddleware("user", "admin"),
  uploadCarImages,
  createCar
);

router.patch("/:id", authenticateMiddleware, uploadCarImages, updateCar);

router.patch("/:id/status", authenticateMiddleware, updateCarStatus);

router.delete("/:id", authenticateMiddleware, deleteCar);

module.exports = router;
