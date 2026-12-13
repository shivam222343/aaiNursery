const express = require('express');
const {
  getProducts,
  getProductBySlugOrId,
  getCatalogMeta,
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

// Admin catalog management (must be before /:identifier)
router.get('/admin/all', protect, adminOnly, getAdminProducts);
router.post('/', protect, adminOnly, createProduct);
router.put('/:id', protect, adminOnly, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

// Public browsing routes (no login required to view products)
router.get('/', getProducts);
router.get('/meta', getCatalogMeta);
router.get('/:identifier', getProductBySlugOrId);

module.exports = router;
