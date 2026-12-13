const Razorpay = require('razorpay');
const crypto = require('crypto');
const config = require('../config/env');

let razorpayInstance = null;

function isRazorpayConfigured() {
  return Boolean(
    config.razorpayKeyId &&
      config.razorpayKeySecret &&
      !config.razorpayKeyId.includes('your_razorpay')
  );
}

function getRazorpayClient() {
  if (!isRazorpayConfigured()) {
    return null;
  }
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: config.razorpayKeyId,
      key_secret: config.razorpayKeySecret,
    });
  }
  return razorpayInstance;
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  if (!config.razorpayKeySecret) return false;
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', config.razorpayKeySecret)
    .update(body)
    .digest('hex');
  return expectedSignature === signature;
}

module.exports = {
  isRazorpayConfigured,
  getRazorpayClient,
  verifyRazorpaySignature,
};
