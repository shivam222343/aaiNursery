const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { getCache, setCache, deleteCache } = require('../utils/cache');

function cartCacheKey(userId) {
  return `cart:${userId}`;
}

async function buildFormattedCart(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product').lean();
  if (!cart) {
    return { items: [], subtotal: 0, itemCount: 0 };
  }

  const validItems = cart.items
    .filter((item) => item.product && item.product.isActive)
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      price: item.product.price,
      lineTotal: item.product.price * item.quantity,
    }));

  const subtotal = validItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = validItems.reduce((sum, item) => sum + item.quantity, 0);

  return { items: validItems, subtotal, itemCount };
}

async function syncCartCache(userId) {
  const formatted = await buildFormattedCart(userId);
  await setCache(cartCacheKey(userId), formatted, 600);
  return formatted;
}

async function getCart(req, res, next) {
  try {
    const cached = await getCache(cartCacheKey(req.user._id));
    if (cached) {
      return res.json({ success: true, ...cached, fromCache: true });
    }
    const cart = await syncCartCache(req.user._id);
    res.json({ success: true, ...cart });
  } catch (error) {
    next(error);
  }
}

async function addToCart(req, res, next) {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = Math.max(1, Number(quantity) || 1);

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    if (product.stock < qty) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock.`,
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [{ product: product._id, quantity: qty, priceAtAdd: product.price }],
      });
    } else {
      const existingIdx = cart.items.findIndex(
        (i) => i.product.toString() === product._id.toString()
      );
      if (existingIdx > -1) {
        const nextQty = cart.items[existingIdx].quantity + qty;
        if (nextQty > product.stock) {
          return res.status(400).json({
            success: false,
            message: `Maximum available stock is ${product.stock}.`,
          });
        }
        cart.items[existingIdx].quantity = nextQty;
        cart.items[existingIdx].priceAtAdd = product.price;
      } else {
        cart.items.push({ product: product._id, quantity: qty, priceAtAdd: product.price });
      }
      await cart.save();
    }

    const formatted = await syncCartCache(req.user._id);
    res.json({ success: true, ...formatted });
  } catch (error) {
    next(error);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;
    const qty = Number(quantity);

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart not found.' });
    }

    const idx = cart.items.findIndex((i) => i.product.toString() === productId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Item not found in cart.' });
    }

    if (qty <= 0) {
      cart.items.splice(idx, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product || !product.isActive) {
        cart.items.splice(idx, 1);
      } else if (qty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} unit(s) available in stock.`,
        });
      } else {
        cart.items[idx].quantity = qty;
        cart.items[idx].priceAtAdd = product.price;
      }
    }

    await cart.save();
    const formatted = await syncCartCache(req.user._id);
    res.json({ success: true, ...formatted });
  } catch (error) {
    next(error);
  }
}

async function removeCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      return res.json({ success: true, items: [], subtotal: 0, itemCount: 0 });
    }

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();
    const formatted = await syncCartCache(req.user._id);
    res.json({ success: true, ...formatted });
  } catch (error) {
    next(error);
  }
}

async function mergeGuestCart(req, res, next) {
  try {
    const { items = [] } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      const formatted = await syncCartCache(req.user._id);
      return res.json({ success: true, ...formatted });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) {
      cart = new Cart({ user: req.user._id, items: [] });
    }

    for (const incoming of items) {
      if (!incoming.productId) continue;
      const product = await Product.findOne({ _id: incoming.productId, isActive: true });
      if (!product || product.stock <= 0) continue;

      const qty = Math.min(product.stock, Math.max(1, Number(incoming.quantity) || 1));
      const existingIdx = cart.items.findIndex(
        (i) => i.product.toString() === product._id.toString()
      );
      if (existingIdx > -1) {
        cart.items[existingIdx].quantity = Math.min(
          product.stock,
          cart.items[existingIdx].quantity + qty
        );
        cart.items[existingIdx].priceAtAdd = product.price;
      } else {
        cart.items.push({ product: product._id, quantity: qty, priceAtAdd: product.price });
      }
    }

    await cart.save();
    const formatted = await syncCartCache(req.user._id);
    res.json({ success: true, ...formatted });
  } catch (error) {
    next(error);
  }
}

async function clearCart(req, res, next) {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { $set: { items: [] } });
    await deleteCache(cartCacheKey(req.user._id));
    res.json({ success: true, items: [], subtotal: 0, itemCount: 0 });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  mergeGuestCart,
  clearCart,
  buildFormattedCart,
  cartCacheKey,
};
