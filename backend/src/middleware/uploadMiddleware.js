const multer = require('multer');

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const FILE_MIME_TYPES = new Set([
  ...IMAGE_MIME_TYPES,
  'application/pdf',
  'text/plain',
  'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

function createUploadMiddleware(allowedMimeTypes) {
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 10 * 1024 * 1024, // 10 MB per file
      files: 6,
    },
    fileFilter: (_req, file, cb) => {
      if (allowedMimeTypes.has(file.mimetype)) {
        return cb(null, true);
      }
      const err = new Error(`Unsupported file type: ${file.mimetype}`);
      err.statusCode = 400;
      return cb(err, false);
    },
  });
}

const imageUpload = createUploadMiddleware(IMAGE_MIME_TYPES);
const fileUpload = createUploadMiddleware(FILE_MIME_TYPES);

module.exports = {
  uploadSingleImage: imageUpload.single('image'),
  uploadMultipleImages: imageUpload.array('images', 6),
  uploadSingleFile: fileUpload.single('file'),
};
