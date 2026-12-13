const express = require('express');
const {
  register,
  login,
  googleAuth,
  logout,
  getMe,
  updateProfile,
  saveAddress,
  selectDefaultAddress,
  deleteAddress,
  getAllUsersAdmin,
  updateUserRoleAdmin,
} = require('../controllers/authController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.post('/google', googleAuth);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.post('/addresses', protect, saveAddress);
router.put('/addresses/:addressId/select', protect, selectDefaultAddress);
router.delete('/addresses/:addressId', protect, deleteAddress);
router.get('/admin/users', protect, adminOnly, getAllUsersAdmin);
router.put('/admin/users/:id/role', protect, adminOnly, updateUserRoleAdmin);

module.exports = router;
