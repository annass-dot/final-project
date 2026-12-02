const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { v2: cloudinary } = require("cloudinary");

/**
 * Image storage abstraction.
 *  - Production: uploads to Cloudinary (CDN, survives container restarts).
 *  - Local dev / tests without credentials: falls back to ./uploads on disk.
 * Stored values are either a full https URL (Cloudinary) or a bare filename (local).
 */
const isCloudConfigured = () =>
  Boolean(process.env.CLOUDINARY_URL || (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY));

if (isCloudConfigured() && !process.env.CLOUDINARY_URL) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

const FOLDER_ROOT = process.env.CLOUDINARY_FOLDER || "siarhub";
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");

const uploadToCloudinary = (file, folder) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${FOLDER_ROOT}/${folder}`,
        resource_type: "image",
        transformation: [{ width: 1600, height: 1600, crop: "limit", quality: "auto", fetch_format: "auto" }],
      },
      (err, result) => (err ? reject(err) : resolve(result.secure_url))
    );
    stream.end(file.buffer);
  });

const uploadToDisk = async (file, folder) => {
  const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
  const name = `${folder.slice(0, -1)}-${Date.now()}-${crypto.randomInt(1e9)}${ext}`;
  await fs.mkdir(path.join(UPLOAD_DIR, folder), { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, folder, name), file.buffer);
  return name;
};

/** @param {Express.Multer.File} file  @param {"cars"|"users"} folder */
const uploadImage = (file, folder) =>
  isCloudConfigured() ? uploadToCloudinary(file, folder) : uploadToDisk(file, folder);

const uploadImages = (files = [], folder) => Promise.all(files.map((f) => uploadImage(f, folder)));

/** Derives the Cloudinary public_id from a delivery URL. */
const publicIdFromUrl = (url) => {
  const match = url.match(/\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?(.+)\.[a-z0-9]+$/i);
  return match ? match[1] : null;
};

const deleteImage = async (value, folder) => {
  if (!value || value === "default-user.webp") return;
  try {
    if (/^https?:\/\//.test(value)) {
      if (!isCloudConfigured() || !value.includes("res.cloudinary.com")) return;
      const publicId = publicIdFromUrl(value);
      if (publicId) await cloudinary.uploader.destroy(publicId);
    } else {
      await fs.unlink(path.join(UPLOAD_DIR, folder, path.basename(value)));
    }
  } catch (err) {
    if (err.code !== "ENOENT") console.error("Failed to delete image", value, err.message);
  }
};

const deleteImages = (values = [], folder) => Promise.all(values.map((v) => deleteImage(v, folder)));

module.exports = { uploadImage, uploadImages, deleteImage, deleteImages, isCloudConfigured, publicIdFromUrl };
