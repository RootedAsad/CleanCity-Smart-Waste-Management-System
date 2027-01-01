const multer = require("multer");

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE,
    files: 1
  },
  fileFilter(req, file, callback) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPEG, PNG and WEBP images are allowed");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  }
});

const complaintImageUpload = upload.single("image");

module.exports = { complaintImageUpload, MAX_IMAGE_SIZE };
