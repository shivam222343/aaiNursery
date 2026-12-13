import React from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    subtotal,
    itemCount,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeFromCart,
    requireLoginToBuy,
  } = useCart();
  const { lang, t } = useLanguage();

  const freeShippingThreshold = 1999;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  const handleCheckout = () => {
    requireLoginToBuy(() => {
      setDrawerOpen(false);
      navigate('/checkout');
    });
  };

  return (
    <AnimatePresence>
      {drawerOpen && (
        <motion.div
          className="cart-drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setDrawerOpen(false)}
        >
          <motion.aside
            className="cart-drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                padding: '16px 20px',
                borderBottom: '1px solid #e5e7eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: '#288937',
                color: '#ffffff',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <ShoppingBag size={18} />
                <span style={{ fontWeight: 700, fontSize: 14, letterSpacing: '0.04em' }}>
                  {t.cart.title} ({itemCount})
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#ffffff' }}
                aria-label="Close Cart"
              >
                <X size={20} />
              </button>
            </div>

            {/* Shipping Notice */}
            {items.length > 0 && (
              <div
                style={{
                  padding: '10px 20px',
                  background: '#f2fbf3',
                  borderBottom: '1px solid #d9eedc',
                  fontSize: 12.5,
                  color: '#1f6e2b',
                  fontWeight: 600,
                }}
              >
                {remainingForFreeShipping === 0
                  ? t.cart.freeShippingUnlocked
                  : `${t.cart.freeShippingProgressPrefix}${remainingForFreeShipping.toLocaleString(
                      'en-IN'
                    )} ${t.cart.freeShippingProgressSuffix}`}
              </div>
            )}

            {/* Cart Items */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
              {items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 16px', color: '#6b7280' }}>
                  <ShoppingBag
                    size={44}
                    strokeWidth={1.3}
                    style={{ margin: '0 auto 12px', opacity: 0.5 }}
                  />
                  <p style={{ fontWeight: 600, color: '#1f2937', marginBottom: 6 }}>
                    {t.cart.emptyTitle}
                  </p>
                  <p style={{ fontSize: 13, marginBottom: 18 }}>{t.cart.emptySubtitle}</p>
                  <button
                    type="button"
                    className="promo-shop-btn"
                    onClick={() => {
                      setDrawerOpen(false);
                      navigate('/shop');
                    }}
                  >
                    {t.cart.exploreProducts}
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {items.map((item) => {
                    const itemTitle =
                      (lang === 'mr' || lang === 'hi') && item.product.marathiName
                        ? item.product.marathiName
                        : item.product.name;
                    return (
                      <div
                        key={item.product._id}
                        style={{
                          display: 'flex',
                          gap: 12,
                          paddingBottom: 14,
                          borderBottom: '1px solid #f0f0f0',
                        }}
                      >
                        <img
                          src={item.product.images?.[0] || '/images/prod-tiller.jpg'}
                          alt={itemTitle}
                          style={{
                            width: 72,
                            height: 72,
                            objectFit: 'contain',
                            border: '1px solid #e5e7eb',
                            borderRadius: 4,
                            padding: 4,
                            background: '#fff',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              fontSize: 13.5,
                              fontWeight: 700,
                              color: '#111827',
                              lineHeight: 1.3,
                            }}
                          >
                            {itemTitle}
                          </div>
                          <div
                            style={{
                              fontSize: 12.5,
                              color: '#288937',
                              fontWeight: 700,
                              marginTop: 4,
                            }}
                          >
                            ₹{Number(item.product.price).toLocaleString('en-IN')}
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              marginTop: 8,
                            }}
                          >
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                border: '1px solid #d1d5db',
                                borderRadius: 4,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.product._id, item.quantity - 1)}
                                style={{
                                  width: 28,
                                  height: 28,
                                  border: 'none',
                                  background: '#f9fafb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                                aria-label="Decrease quantity"
                              >
                                <Minus size={13} />
                              </button>
                              <span style={{ padding: '0 10px', fontSize: 13, fontWeight: 700 }}>
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.product._id, item.quantity + 1)}
                                style={{
                                  width: 28,
                                  height: 28,
                                  border: 'none',
                                  background: '#f9fafb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                                aria-label="Increase quantity"
                              >
                                <Plus size={13} />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeFromCart(item.product._id)}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#ef4444',
                                padding: 4,
                              }}
                              aria-label="Remove item"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div
                style={{
                  padding: '16px 20px 20px',
                  borderTop: '1px solid #e5e7eb',
                  background: '#fafafa',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 14,
                    fontSize: 16,
                    fontWeight: 800,
                    color: '#111827',
                  }}
                >
                  <span>{t.cart.subtotal}</span>
                  <span>₹{Number(subtotal).toLocaleString('en-IN')}</span>
                </div>
                <button type="button" className="btn-primary-full" onClick={handleCheckout}>
                  <span>{t.cart.proceedToCheckout}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
