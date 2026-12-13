import api from './api';

/**
 * Upload a single product image from device to Cloudinary via backend API.
 */
export async function uploadProductImageFile(file) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post('/uploads/product-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

/**
 * Upload multiple product images (up to 6) from device to Cloudinary via backend API.
 */
export async function uploadProductImageFiles(files) {
  const formData = new FormData();
  Array.from(files).forEach((file) => {
    formData.append('images', file);
  });
  const { data } = await api.post('/uploads/product-images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

/**
 * Upload a general image or document file to Cloudinary via backend API.
 */
export async function uploadGeneralFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/uploads/file', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}
