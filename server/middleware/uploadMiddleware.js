const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

/**
 * Uploads a multer file buffer to Cloudinary if configured, or falls back to local /uploads storage.
 */
async function uploadBufferToStorage(file, folder = 'dkanetwork/general') {
  if (!file) return null;

  if (isCloudinaryConfigured) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'auto' },
        (error, result) => {
          if (error) return reject(error);
          resolve(result.secure_url);
        }
      );
      stream.end(file.buffer);
    });
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9/_-]/g, '');
  const uploadDir = path.join(__dirname, '..', 'uploads', safeFolder);
  fs.mkdirSync(uploadDir, { recursive: true });
  const ext = path.extname(file.originalname || '') || '.bin';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(uploadDir, filename);
  fs.writeFileSync(fullPath, file.buffer);
  return `/uploads/${safeFolder}/${filename}`;
}

module.exports = { upload, uploadBufferToStorage };
