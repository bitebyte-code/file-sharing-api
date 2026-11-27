const multer = require("multer");
const path = require("path");
const fs = require("fs");
const tempDir = path.join(__dirname, "../../uploads/temp");
fs.mkdirSync(tempDir, { recursive: true });
const allowedTypes = new Set([
  "application/pdf", "image/png", "image/jpeg", "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
]);
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, tempDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, "_")}`)
});
module.exports = multer({
  storage,
  limits: { fileSize: Number(process.env.MAX_FILE_SIZE || 5242880), files: 1 },
  fileFilter: (req, file, cb) => allowedTypes.has(file.mimetype) ? cb(null, true) : cb(new Error("File type not allowed"))
});
