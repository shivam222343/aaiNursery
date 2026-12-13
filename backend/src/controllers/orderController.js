const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const User = require('../models/User');
const { deleteCache, invalidatePattern } = require('../utils/cache');
const { cartCacheKey } = require('./cartController');

function generateOrderNumber() {
  const ts = Date.now().toString().slice(-6);
  const rand = Math.floor(100 + Math.random() * 900);
  return `AAI-${ts}${rand}`;
}

function calculateShipping(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= 1999 ? 0 : 120;
}

async function prepareOrderItemsFromCartOrPayload(userId, directItems) {
  let sourceItems = [];

  if (Array.isArray(directItems) && directItems.length > 0) {
    sourceItems = directItems;
  } else {
    const cart = await Cart.findOne({ user: userId }).lean();
    if (!cart || cart.items.length === 0) {
      throw Object.assign(new Error('Your shopping cart is empty.'), { statusCode: 400 });
    }
    sourceItems = cart.items.map((i) => ({
      productId: i.product.toString(),
      quantity: i.quantity,
    }));
  }

  const orderItems = [];
  let subtotal = 0;

  for (const item of sourceItems) {
    const product = await Product.findOne({ _id: item.productId, isActive: true });
    if (!product) {
      throw Object.assign(new Error('One of the selected products is no longer available.'), {
        statusCode: 404,
      });
    }
    const qty = Math.max(1, Number(item.quantity) || 1);
    if (product.stock < qty) {
      throw Object.assign(
        new Error(`Insufficient stock for "${product.name}". Available: ${product.stock}.`),
        { statusCode: 400 }
      );
    }

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images?.[0] || '',
      price: product.price,
      quantity: qty,
      unit: product.unit || 'Piece',
    });
    subtotal += product.price * qty;
  }

  const shippingCharge = calculateShipping(subtotal);
  const totalAmount = subtotal + shippingCharge;
  return { orderItems, subtotal, shippingCharge, totalAmount };
}

async function finalizeOrderInventoryAndCart(
  userId,
  orderItems,
  shippingAddress,
  usedDirectItems,
  paymentMethod = 'COD'
) {
  for (const item of orderItems) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: -item.quantity },
    });
  }

  if (!usedDirectItems) {
    await Cart.findOneAndUpdate({ user: userId }, { $set: { items: [] } });
    await deleteCache(cartCacheKey(userId));
  }

  const user = await User.findById(userId);
  if (user) {
    const cleanAddr = {
      label: shippingAddress.label || 'Farm / Home',
      fullName: (shippingAddress.fullName || '').trim(),
      phone: (shippingAddress.phone || '').trim(),
      street: (shippingAddress.street || '').trim(),
      villageOrCity: (shippingAddress.villageOrCity || '').trim(),
      taluka: (shippingAddress.taluka || '').trim(),
      district: (shippingAddress.district || '').trim(),
      state: (shippingAddress.state || 'Maharashtra').trim(),
      pincode: (shippingAddress.pincode || '').trim(),
    };

    user.savedAddress = cleanAddr;
    user.phone = cleanAddr.phone;
    user.lastPaymentMethod = paymentMethod;

    if (!Array.isArray(user.savedAddresses)) {
      user.savedAddresses = [];
    }

    const match = user.savedAddresses.find(
      (a) =>
        a.street?.toLowerCase() === cleanAddr.street.toLowerCase() &&
        a.villageOrCity?.toLowerCase() === cleanAddr.villageOrCity.toLowerCase() &&
        a.pincode === cleanAddr.pincode &&
        a.phone === cleanAddr.phone
    );

    user.savedAddresses.forEach((a) => {
      a.isDefault = false;
    });

    if (match) {
      Object.assign(match, cleanAddr);
      match.isDefault = true;
    } else {
      user.savedAddresses.push({ ...cleanAddr, isDefault: true });
    }

    await user.save();
  }

  await invalidatePattern('products:*');
  await invalidatePattern('product:*');
}

async function placeCodOrder(req, res, next) {
  try {
    const { shippingAddress, items, notes = '' } = req.body;

    if (
      !shippingAddress ||
      !shippingAddress.fullName ||
      !shippingAddress.phone ||
      !shippingAddress.street ||
      !shippingAddress.villageOrCity ||
      !shippingAddress.district ||
      !shippingAddress.pincode
    ) {
      return res.status(400).json({
        success: false,
        message: 'Complete shipping address is required.',
      });
    }

    const usedDirectItems = Array.isArray(items) && items.length > 0;
    const { orderItems, subtotal, shippingCharge, totalAmount } =
      await prepareOrderItemsFromCartOrPayload(req.user._id, items);

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingCharge,
      totalAmount,
      paymentMethod: 'COD',
      paymentStatus: 'COD_PENDING',
      orderStatus: 'CONFIRMED',
      notes,
    });

    await finalizeOrderInventoryAndCart(req.user._id, orderItems, shippingAddress, usedDirectItems, 'COD');

    res.status(201).json({
      success: true,
      message: 'Cash on Delivery order placed successfully!',
      order,
    });
  } catch (error) {
    next(error);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, orders });
  } catch (error) {
    next(error);
  }
}

async function getOrderById(req, res, next) {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    }).lean();

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

async function getAdminOrdersAndStats(req, res, next) {
  try {
    const [orders, totalProducts, lowStockCount, totalCustomers] = await Promise.all([
      Order.find({})
        .populate('user', 'name email phone')
        .sort({ createdAt: -1 })
        .lean(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $lte: 10 } }),
      User.countDocuments({ role: 'customer' }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'CANCELLED')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

    const pendingOrders = orders.filter(
      (o) => !['DELIVERED', 'CANCELLED'].includes(o.orderStatus)
    ).length;

    res.json({
      success: true,
      orders,
      stats: {
        totalOrders: orders.length,
        pendingOrders,
        totalRevenue,
        totalProducts,
        lowStockCount,
        totalCustomers,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function updateAdminOrderStatus(req, res, next) {
  try {
    const { orderStatus, paymentStatus } = req.body;
    const updates = {};
    if (orderStatus) updates.orderStatus = orderStatus;
    if (paymentStatus) updates.paymentStatus = paymentStatus;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate('user', 'name email phone')
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  placeCodOrder,
  getMyOrders,
  getOrderById,
  getAdminOrdersAndStats,
  updateAdminOrderStatus,
  prepareOrderItemsFromCartOrPayload,
  finalizeOrderInventoryAndCart,
  generateOrderNumber,
};
