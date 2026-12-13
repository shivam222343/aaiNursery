const express = require('express');
const {
  placeCodOrder,
  getMyOrders,
  getOrderById,
  getAdminOrdersAndStats,
  updateAdminOrderStatus,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

// Admin order management (must be before /:id)
router.get('/admin/all', adminOnly, getAdminOrdersAndStats);
router.put('/admin/:id/status', adminOnly, updateAdminOrderStatus);

router.post('/cod', placeCodOrder);
router.get('/my', getMyOrders);
router.get('/:id', getOrderById);

module.exports = router;
