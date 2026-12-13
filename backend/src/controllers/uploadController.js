const config = require('../config/env');
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../utils/cloudinary');

function formatUploadResponse(result, originalName) {
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType: result.resource_type,
    format: result.format,
    width: result.width,
    height: result.height,
    bytes: result.bytes,
    originalFilename: originalName || result.original_filename,
  };
}

/**
 * GET /api/uploads/status
 * Reports whether Cloudinary is ready for uploads (without exposing secrets).
 */
function getUploadStatus(_req, res) {
  res.json({
    success: true,
    configured: isCloudinaryConfigured(),
    cloudName: config.cloudinaryCloudName || null,
    uploadPreset: config.cloudinaryUploadPreset || null,
  });
}

/**
 * POST /api/uploads/product-image
 * Admin single product image upload from device to Cloudinary.
 */
async function uploadProductImage(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select an image file to upload.',
      });
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: 'aai-nursery/products',
      resourceType: 'image',
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    res.status(201).json({
      success: true,
      file: formatUploadResponse(result, req.file.originalname),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/uploads/product-images
 * Admin multi product image upload (up to 6 images) from device to Cloudinary.
 */
async function uploadProductImages(req, res, next) {
  try {
    const files = req.files || [];
    if (!files.length) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image file to upload.',
      });
    }

    const uploaded = await Promise.all(
      files.map(async (f) => {
        const result = await uploadBufferToCloudinary(f.buffer, {
          folder: 'aai-nursery/products',
          resourceType: 'image',
          filename: f.originalname,
          mimeType: f.mimetype,
        });
        return formatUploadResponse(result, f.originalname);
      })
    );

    res.status(201).json({
      success: true,
      files: uploaded,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/uploads/file
 * Authenticated general image or document upload to Cloudinary (resource_type: auto).
 */
async function uploadGenericFile(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please select a file to upload.',
      });
    }

    const result = await uploadBufferToCloudinary(req.file.buffer, {
      folder: 'aai-nursery/files',
      resourceType: 'auto',
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
    });

    res.status(201).json({
      success: true,
      file: formatUploadResponse(result, req.file.originalname),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/uploads/asset
 * Admin asset removal from Cloudinary by publicId.
 */
async function removeUploadedAsset(req, res, next) {
  try {
    const { publicId, resourceType = 'image' } = req.body || {};
    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: 'publicId is required.',
      });
    }

    const result = await deleteFromCloudinary(publicId, resourceType);
    res.json({ success: true, result });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUploadStatus,
  uploadProductImage,
  uploadProductImages,
  uploadGenericFile,
  removeUploadedAsset,
};
