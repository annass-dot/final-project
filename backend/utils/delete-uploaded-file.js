const fs = require("fs");
const path = require("path");

const deleteUploadedFile = (folder, filename) => {
  if (!filename) return;

  const filePath = path.join(__dirname, "..", "uploads", folder, filename);

  fs.unlink(filePath, (err) => {
    if (err && err.code !== "ENOENT") {
      console.error(`Failed to delete file ${filePath}:`, err.message);
    }
  });
};

module.exports = deleteUploadedFile;
