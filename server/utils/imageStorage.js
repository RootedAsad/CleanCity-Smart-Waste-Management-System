const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");

const DEFAULT_STORAGE_DIR = path.join(__dirname, "..", "uploads", "complaints");
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);

async function ensureStorageDirectory(storageDirectory) {
  await fs.mkdir(storageDirectory, { recursive: true, mode: 0o750 });
}

function getStorageDirectory() {
  return path.resolve(process.env.COMPLAINT_UPLOAD_DIR || DEFAULT_STORAGE_DIR);
}

async function processAndStoreImage(buffer) {
  let metadata;
  try {
    metadata = await sharp(buffer, { failOn: "error" }).metadata();
  } catch {
    const error = new Error("The uploaded file is not a valid image");
    error.statusCode = 400;
    throw error;
  }

  if (!ALLOWED_FORMATS.has(metadata.format)) {
    const error = new Error("Only JPEG, PNG and WEBP images are allowed");
    error.statusCode = 400;
    throw error;
  }
  if (!metadata.width || !metadata.height || metadata.width * metadata.height > 40_000_000) {
    const error = new Error("The uploaded image dimensions are invalid or too large");
    error.statusCode = 400;
    throw error;
  }

  let processor = sharp(buffer, { failOn: "error" }).rotate();
  let extension;
  let mimeType;

  if (metadata.format === "jpeg") {
    extension = "jpg";
    mimeType = "image/jpeg";
    processor = processor.jpeg({ quality: 88, mozjpeg: true });
  } else if (metadata.format === "png") {
    extension = "png";
    mimeType = "image/png";
    processor = processor.png({ compressionLevel: 8 });
  } else {
    extension = "webp";
    mimeType = "image/webp";
    processor = processor.webp({ quality: 88 });
  }

  const outputBuffer = await processor.toBuffer();
  const storageDirectory = getStorageDirectory();
  await ensureStorageDirectory(storageDirectory);
  const storedName = `${crypto.randomUUID()}.${extension}`;
  const filePath = path.join(storageDirectory, storedName);
  await fs.writeFile(filePath, outputBuffer, { flag: "wx", mode: 0o640 });

  return {
    storageName: storedName,
    filePath,
    url: `/api/complaints/image/${storedName}`,
    mimeType,
    size: outputBuffer.length,
    width: metadata.width,
    height: metadata.height,
    uploadedAt: new Date()
  };
}

async function removeStoredImage(storageName) {
  if (!storageName || !/^[a-f\d-]+\.(jpg|png|webp)$/i.test(storageName)) return;
  const storageDirectory = getStorageDirectory();
  await fs.unlink(path.join(storageDirectory, storageName)).catch(() => {});
}

function resolveStoredImage(storageName) {
  if (!storageName || !/^[a-f\d-]+\.(jpg|png|webp)$/i.test(storageName)) return null;
  return path.resolve(getStorageDirectory(), storageName);
}

module.exports = {
  processAndStoreImage,
  removeStoredImage,
  resolveStoredImage
};
