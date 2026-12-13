const Order = require('../models/Order');
const config = require('../config/env');
const {
  isRazorpayConfigured,
  getRazorpayClient,
  verifyRazorpaySignature,
} = require('../utils/razorpay');
const { getCache, setCache, deleteCache } = require('../utils/cache');
const {
  prepareOrderItemsFromCartOrPayload,
  finalizeOrderInventoryAndCart,
  generateOrderNumber,
} = require('./orderController');

async function getPaymentConfig(req, res) {
  res.json({
    success: true,
    razorpayEnabled: isRazorpayConfigured(),
    razorpayKeyId: isRazorpayConfigured() ? config.razorpayKeyId : '',
    codEnabled: true,
  });
}

async function createRazorpayOrder(req, res, next) {
  try {
    if (!isRazorpayConfigured()) {
      return res.status(503).json({
        success: false,
        message: 'Online payment is currently unavailable. Please choose Cash on Delivery.',
      });
    }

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
        message: 'Complete shipping address is required before payment.',
      });
    }

    const usedDirectItems = Array.isArray(items) && items.length > 0;
    const { orderItems, subtotal, shippingCharge, totalAmount } =
      await prepareOrderItemsFromCartOrPayload(req.user._id, items);

    const razorpay = getRazorpayClient();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: {
        userId: req.user._id.toString(),
        customerName: shippingAddress.fullName,
      },
    });

    await setCache(
      `rzp_pending:${rzpOrder.id}`,
      {
        userId: req.user._id.toString(),
        orderItems,
        shippingAddress,
        subtotal,
        shippingCharge,
        totalAmount,
        usedDirectItems,
        notes,
      },
      1800
    );

    res.json({
      success: true,
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId: config.razorpayKeyId,
      summary: { subtotal, shippingCharge, totalAmount },
    });
  } catch (error) {
    next(error);
  }
}

async function verifyRazorpayPayment(req, res, next) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      shippingAddress,
      items,
      notes = '',
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Incomplete Razorpay payment verification payload.',
      });
    }

    const isValid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed. Order was not confirmed.',
      });
    }

    const existingOrder = await Order.findOne({ 'razorpay.orderId': razorpay_order_id });
    if (existingOrder) {
      return res.json({ success: true, order: existingOrder });
    }

    const pendingKey = `rzp_pending:${razorpay_order_id}`;
    const pending = await getCache(pendingKey);

    let orderData;
    if (pending && pending.userId === req.user._id.toString()) {
      orderData = pending;
    } else {
      const usedDirectItems = Array.isArray(items) && items.length > 0;
      const computed = await prepareOrderItemsFromCartOrPayload(req.user._id, items);
      orderData = {
        ...computed,
        shippingAddress,
        usedDirectItems,
        notes,
      };
    }

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderData.orderItems,
      shippingAddress: orderData.shippingAddress,
      subtotal: orderData.subtotal,
      shippingCharge: orderData.shippingCharge,
      totalAmount: orderData.totalAmount,
      paymentMethod: 'RAZORPAY',
      paymentStatus: 'PAID',
      orderStatus: 'CONFIRMED',
      razorpay: {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      },
      notes: orderData.notes || '',
    });

    await finalizeOrderInventoryAndCart(
      req.user._id,
      orderData.orderItems,
      orderData.shippingAddress,
      orderData.usedDirectItems,
      'RAZORPAY'
    );
    await deleteCache(pendingKey);

    res.status(201).json({
      success: true,
      message: 'Payment verified and order confirmed!',
      order,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
};
