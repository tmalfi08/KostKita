const multer = require('multer');
const path = require('path');
const fs = require('fs');

const ALLOWED_DOC_MIMES = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
const ALLOWED_IMG_MIMES = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const privateVerificationDir = path.join(__dirname, '..', 'storage', 'private', 'verifications');
const publicPropertyDir = path.join(__dirname, '..', 'uploads', 'properties');
const privatePaymentDir = path.join(__dirname, '..', 'storage', 'private', 'payments');

ensureDir(privateVerificationDir);
ensureDir(publicPropertyDir);
ensureDir(privatePaymentDir);

const createUploader = (destDir, allowedMimes, maxSizeMB = 5) => {
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      ensureDir(destDir);
      cb(null, destDir);
    },
    filename: (req, file, cb) => {
      const safeExt = path.extname(file.originalname).toLowerCase();
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${file.fieldname}-${uniqueSuffix}${safeExt}`);
    },
  });

  const fileFilter = (req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file tidak didukung. Gunakan JPG, PNG, atau PDF.'), false);
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
  });
};

const uploadVerificationDocs = createUploader(privateVerificationDir, ALLOWED_DOC_MIMES, 5);
const uploadPropertyImages = createUploader(publicPropertyDir, ALLOWED_IMG_MIMES, 5);
const uploadPaymentProof = createUploader(privatePaymentDir, ALLOWED_DOC_MIMES, 5);

module.exports = {
  uploadVerificationDocs,
  uploadPropertyImages,
  uploadPaymentProof,
  privateVerificationDir,
  publicPropertyDir,
  privatePaymentDir,
};
