const { v2: cloudinary } = require('cloudinary');
const config = require('../config/env');

let configured = false;

function ensureCloudinaryConfigured() {
  if (configured) return true;
  if (!config.cloudinaryCloudName) {
    return false;
  }

  if (config.cloudinaryApiKey && config.cloudinaryApiSecret) {
    cloudinary.config({
      cloud_name: config.cloudinaryCloudName,
      api_key: config.cloudinaryApiKey,
      api_secret: config.cloudinaryApiSecret,
      secure: true,
    });
  }

  configured = true;
  return true;
}

function isCloudinaryConfigured() {
  return Boolean(
    config.cloudinaryCloudName &&
      (config.cloudinaryUploadPreset ||
        (config.cloudinaryApiKey && config.cloudinaryApiSecret))
  );
}

/**
 * Upload a file buffer to Cloudinary.
 * Uses the configured upload preset directly (fast unsigned upload with preset rules),
 * or falls back to signed SDK upload if no preset is configured.
 */
async function uploadBufferToCloudinary(buffer, options = {}) {
  if (!ensureCloudinaryConfigured()) {
    const err = new Error(
      'Cloudinary is not fully configured on the server (CLOUDINARY_CLOUD_NAME is missing).'
    );
    err.statusCode = 503;
    throw err;
  }

  const resourceType = options.resourceType || 'auto';
  const folder = options.folder || 'aai-nursery';
  const filename = options.filename || `upload-${Date.now()}`;
  const mimeType = options.mimeType || 'application/octet-stream';

  // Primary path: upload with the configured Cloudinary upload preset
  if (config.cloudinaryUploadPreset) {
    const form = new FormData();
    form.append('file', new Blob([buffer], { type: mimeType }), filename);
    form.append('upload_preset', config.cloudinaryUploadPreset);
    if (folder) form.append('folder', folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(
        config.cloudinaryCloudName
      )}/${encodeURIComponent(resourceType)}/upload`,
      {
        method: 'POST',
        body: form,
      }
    );

    const data = await response.json().catch(() => ({}));
    if (response.ok && data.secure_url) {
      return data;
    }

    // If preset upload itself failed and we have full API key/secret, try signed upload below
    if (!config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
      const uploadErr = new Error(data?.error?.message || 'Cloudinary upload failed.');
      uploadErr.statusCode = response.status || 502;
      throw uploadErr;
    }
  }

  // Fallback path: signed SDK upload
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder,
      resource_type: resourceType,
      ...(options.publicId ? { public_id: options.publicId } : {}),
    };

    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error) {
        const uploadErr = new Error(error.message || 'Cloudinary upload failed.');
        uploadErr.statusCode = error.http_code || 502;
        return reject(uploadErr);
      }
      return resolve(result);
    });

    stream.end(buffer);
  });
}

async function deleteFromCloudinary(publicId, resourceType = 'image') {
  if (
    !ensureCloudinaryConfigured() ||
    !config.cloudinaryApiKey ||
    !config.cloudinaryApiSecret
  ) {
    const err = new Error('Cloudinary API key/secret required to delete assets.');
    err.statusCode = 503;
    throw err;
  }

  return cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

module.exports = {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
