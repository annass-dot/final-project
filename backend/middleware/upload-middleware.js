const multer = require("multer");
const AppError = require("../utils/app-error");

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const fileFilter = (req, file, cb) => {
  if (ALLOWED.includes(file.mimetype)) cb(null, true);
  else cb(new AppError("Only JPEG, PNG, WEBP or GIF images are allowed", 400), false);
};

// Files are kept in memory and streamed to cloud storage by services/storage.js,
// so nothing is written to the (ephemeral) disk of the hosting container.
const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
});

module.exports = {
  uploadCarImages: upload.array("images", 10),
  uploadUserImage: upload.single("imageUrl"),
};
