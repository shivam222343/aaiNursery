const express = require('express');
const {
  getUploadStatus,
  uploadProductImage,
  uploadProductImages,
  uploadGenericFile,
  removeUploadedAsset,
} = require('../controllers/uploadController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const {
  uploadSingleImage,
  uploadMultipleImages,
  uploadSingleFile,
} = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/status', protect, adminOnly, getUploadStatus);
router.post('/product-image', protect, adminOnly, uploadSingleImage, uploadProductImage);
router.post('/product-images', protect, adminOnly, uploadMultipleImages, uploadProductImages);
router.post('/file', protect, uploadSingleFile, uploadGenericFile);
router.delete('/asset', protect, adminOnly, removeUploadedAsset);

module.exports = router;
