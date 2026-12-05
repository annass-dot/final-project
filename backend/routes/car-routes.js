const express = require("express");
const c = require("../controllers/car-controllers");
const authenticate = require("../middleware/authenticate-middleware");
const { optionalAuth } = require("../middleware/authenticate-middleware");
const authorize = require("../middleware/authorize-middleware");
const { uploadCarImages } = require("../middleware/upload-middleware");
const sanitize = require("../middleware/sanitize-middleware");
const v = require("../middleware/validators");

const router = express.Router();
const anyRole = authorize("user", "moderator", "admin");

router.get("/", optionalAuth, v.listQuery, c.getAllCars);
router.get("/mine", authenticate, anyRole, c.getMyCars);
router.get("/:id", optionalAuth, v.idParam, c.getCarById);

router.post("/", authenticate, anyRole, uploadCarImages, sanitize, v.createCar, c.createCar);
router.patch("/:id", authenticate, anyRole, uploadCarImages, sanitize, v.updateCar, c.updateCar);
// ownership / staff checks are resource-level and live in the controller
router.patch("/:id/status", authenticate, anyRole, v.carStatus, c.updateCarStatus);
router.delete("/:id", authenticate, anyRole, v.idParam, c.deleteCar);

module.exports = router;
