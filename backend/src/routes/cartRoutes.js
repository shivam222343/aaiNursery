const express = require('express');
const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  mergeGuestCart,
  clearCart,
} = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Cart persistence requires authentication
router.use(protect);

router.get('/', getCart);
router.post('/add', addToCart);
router.post('/merge', mergeGuestCart);
router.put('/item/:productId', updateCartItem);
router.delete('/item/:productId', removeCartItem);
router.delete('/clear', clearCart);

module.exports = router;
