import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'aai_guest_cart';

function readGuestCart() {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }) {
  const { isAuthenticated, openAuthModal } = useAuth();
  const [items, setItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  }, []);

  const recalculateLocal = useCallback((guestItems) => {
    const total = guestItems.reduce((sum, i) => sum + (i.product?.price || 0) * i.quantity, 0);
    const count = guestItems.reduce((sum, i) => sum + i.quantity, 0);
    setItems(
      guestItems.map((i) => ({
        product: i.product,
        quantity: i.quantity,
        price: i.product.price,
        lineTotal: i.product.price * i.quantity,
      }))
    );
    setSubtotal(total);
    setItemCount(count);
  }, []);

  const syncWithServer = useCallback(async () => {
    if (!isAuthenticated) {
      recalculateLocal(readGuestCart());
      return;
    }

    setCartLoading(true);
    try {
      const guestItems = readGuestCart();
      if (guestItems.length > 0) {
        const payload = guestItems.map((i) => ({
          productId: i.product._id,
          quantity: i.quantity,
        }));
        const { data } = await api.post('/cart/merge', { items: payload });
        localStorage.removeItem(GUEST_CART_KEY);
        if (data.success) {
          setItems(data.items || []);
          setSubtotal(data.subtotal || 0);
          setItemCount(data.itemCount || 0);
          return;
        }
      }

      const { data } = await api.get('/cart');
      if (data.success) {
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setItemCount(data.itemCount || 0);
      }
    } catch {
      // Fallback silently if backend temporarily unreachable
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, recalculateLocal]);

  useEffect(() => {
    syncWithServer();
  }, [syncWithServer]);

  const addToCart = async (product, quantity = 1, openDrawer = true) => {
    if (!product || product.stock <= 0) {
      showToast('Sorry, this product is currently out of stock.');
      return;
    }

    if (!isAuthenticated) {
      const guest = readGuestCart();
      const idx = guest.findIndex((i) => i.product._id === product._id);
      if (idx > -1) {
        guest[idx].quantity = Math.min(product.stock, guest[idx].quantity + quantity);
      } else {
        guest.push({ product, quantity });
      }
      writeGuestCart(guest);
      recalculateLocal(guest);
      showToast(`Added "${product.name}" to cart`);
      if (openDrawer) setDrawerOpen(true);
      return;
    }

    try {
      const { data } = await api.post('/cart/add', {
        productId: product._id,
        quantity,
      });
      if (data.success) {
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setItemCount(data.itemCount || 0);
        showToast(`Added "${product.name}" to cart`);
        if (openDrawer) setDrawerOpen(true);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add item to cart');
    }
  };

  const updateQuantity = async (productId, quantity) => {
    if (!isAuthenticated) {
      let guest = readGuestCart();
      if (quantity <= 0) {
        guest = guest.filter((i) => i.product._id !== productId);
      } else {
        guest = guest.map((i) =>
          i.product._id === productId
            ? { ...i, quantity: Math.min(i.product.stock || 99, quantity) }
            : i
        );
      }
      writeGuestCart(guest);
      recalculateLocal(guest);
      return;
    }

    try {
      const { data } = await api.put(`/cart/item/${productId}`, { quantity });
      if (data.success) {
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setItemCount(data.itemCount || 0);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update quantity');
    }
  };

  const removeFromCart = async (productId) => {
    if (!isAuthenticated) {
      const guest = readGuestCart().filter((i) => i.product._id !== productId);
      writeGuestCart(guest);
      recalculateLocal(guest);
      return;
    }

    try {
      const { data } = await api.delete(`/cart/item/${productId}`);
      if (data.success) {
        setItems(data.items || []);
        setSubtotal(data.subtotal || 0);
        setItemCount(data.itemCount || 0);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove item');
    }
  };

  const clearCartState = () => {
    localStorage.removeItem(GUEST_CART_KEY);
    setItems([]);
    setSubtotal(0);
    setItemCount(0);
  };

  const requireLoginToBuy = (onLoggedIn) => {
    if (isAuthenticated) {
      onLoggedIn();
      return;
    }
    setDrawerOpen(false);
    openAuthModal('', onLoggedIn);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        itemCount,
        drawerOpen,
        setDrawerOpen,
        cartLoading,
        toast,
        addToCart,
        updateQuantity,
        removeFromCart,
        syncWithServer,
        clearCartState,
        requireLoginToBuy,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
