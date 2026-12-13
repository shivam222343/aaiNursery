import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Lock } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function OrdersPage() {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { t } = useLanguage();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get('/orders/my')
      .then(({ data }) => {
        if (data.success) setOrders(data.orders || []);
      })
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <main style={{ padding: '70px 0' }}>
        <div className="container" style={{ maxWidth: 480, textAlign: 'center' }}>
          <Lock size={38} color="#288937" style={{ margin: '0 auto 12px' }} />
          <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>{t.orders.signInTitle}</h1>
          <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 20 }}>
            {t.orders.signInDesc}
          </p>
          <button
            type="button"
            className="btn-primary-full"
            onClick={() => openAuthModal(t.orders.signInDesc)}
          >
            {t.orders.loginBtn}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: '28px 0 60px' }}>
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="section-header-bar">
          <h1 className="section-heading-upper">{t.orders.title}</h1>
        </div>

        {loading ? (
          <p style={{ color: '#6b7280' }}>{t.orders.loading}</p>
        ) : orders.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '50px 20px',
              border: '1px solid #e5e7eb',
              borderRadius: 6,
            }}
          >
            <Package size={42} color="#9ca3af" style={{ margin: '0 auto 10px' }} />
            <p style={{ fontWeight: 600, marginBottom: 14 }}>{t.orders.empty}</p>
            <Link to="/shop" className="promo-shop-btn" style={{ padding: '11px 22px' }}>
              {t.orders.startShopping}
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {orders.map((order) => (
              <div
                key={order._id}
                style={{
                  border: '1px solid #e5e7eb',
                  borderRadius: 6,
                  overflow: 'hidden',
                  background: '#ffffff',
                }}
              >
                <div
                  style={{
                    background: '#f8faf8',
                    padding: '12px 18px',
                    borderBottom: '1px solid #e5e7eb',
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                    fontSize: 13,
                  }}
                >
                  <div>
                    <strong>
                      {t.orders.orderHash}
                      {order.orderNumber}
                    </strong>{' '}
                    •{' '}
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span
                      style={{
                        background: '#e7f5e9',
                        color: '#1f6e2b',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                      }}
                    >
                      {order.orderStatus}
                    </span>
                    <span
                      style={{
                        background: '#f3f4f6',
                        color: '#374151',
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 11.5,
                      }}
                    >
                      {order.paymentMethod === 'RAZORPAY'
                        ? t.checkout.onlinePaymentText
                        : t.checkout.codTitle}{' '}
                      •{' '}
                      {order.paymentStatus === 'PAID'
                        ? t.checkout.paidText
                        : order.paymentStatus === 'COD_PENDING'
                        ? t.checkout.payOnDeliveryText
                        : order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div style={{ padding: 18 }}>
                  {order.items.map((item, idx) => (
                    <div
                      key={`${order._id}-${idx}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 0',
                        fontSize: 14,
                      }}
                    >
                      <span>
                        {item.name} × <strong>{item.quantity}</strong>
                      </span>
                      <span style={{ fontWeight: 700 }}>
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                  <div
                    style={{
                      marginTop: 12,
                      paddingTop: 12,
                      borderTop: '1px solid #f0f0f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 14,
                    }}
                  >
                    <span style={{ color: '#6b7280' }}>
                      {t.orders.shipTo}: {order.shippingAddress.villageOrCity},{' '}
                      {order.shippingAddress.district}
                    </span>
                    <strong style={{ fontSize: 16 }}>
                      {t.orders.total}: ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
