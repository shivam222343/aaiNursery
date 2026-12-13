import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, ShieldCheck, Truck, CheckCircle2, Plus, Minus, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import ProductCard from '../components/ProductCard';
import { FALLBACK_PRODUCTS } from '../data/fallbackCatalog';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, requireLoginToBuy } = useCart();
  const { lang, t, translateCategory } = useLanguage();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setQuantity(1);
    api
      .get(`/products/${slug}`)
      .then(({ data }) => {
        if (active && data.success) {
          setProduct(data.product);
          setRelated(data.related || []);
        }
      })
      .catch(() => {
        if (active) {
          const match = FALLBACK_PRODUCTS.find((p) => p.slug === slug || p._id === slug);
          setProduct(match || null);
          if (match) {
            setRelated(
              FALLBACK_PRODUCTS.filter(
                (p) => p._id !== match._id && p.category === match.category
              ).slice(0, 4)
            );
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center', color: '#6b7280' }}>
        {t.product.loadingDetails}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '70px 20px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: 12 }}>{t.product.notFound}</h2>
        <Link to="/shop" className="promo-shop-btn">
          {t.product.returnToShop}
        </Link>
      </div>
    );
  }

  const savings = product.mrp && product.mrp > product.price ? product.mrp - product.price : 0;
  const primaryTitle =
    (lang === 'mr' || lang === 'hi') && product.marathiName
      ? product.marathiName
      : product.name;
  const secondaryTitle =
    (lang === 'mr' || lang === 'hi') && product.marathiName
      ? product.name
      : product.marathiName;

  const handleBuyNow = () => {
    requireLoginToBuy(() => {
      navigate('/checkout', {
        state: {
          buyNowItem: {
            product,
            quantity,
          },
        },
      });
    });
  };

  return (
    <main style={{ padding: '24px 0 60px' }}>
      <div className="container">
        {/* Breadcrumb */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12.5,
            color: '#6b7280',
            marginBottom: 22,
            flexWrap: 'wrap',
          }}
        >
          <Link to="/">{t.product.homeCrumb}</Link>
          <ChevronRight size={14} />
          <Link to={`/shop?category=${encodeURIComponent(product.category)}`}>
            {translateCategory(product.category)}
          </Link>
          <ChevronRight size={14} />
          <span style={{ color: '#111827', fontWeight: 600 }}>{primaryTitle}</span>
        </div>

        {/* Main Detail Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1.15fr',
            gap: 36,
            alignItems: 'start',
            marginBottom: 48,
          }}
          className="product-detail-grid"
        >
          <div
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              padding: 24,
              background: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: 380,
            }}
          >
            <img
              src={product.images?.[0] || '/images/prod-tiller.jpg'}
              alt={primaryTitle}
              style={{ maxHeight: 360, objectFit: 'contain' }}
            />
          </div>

          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#288937',
                letterSpacing: '0.05em',
                marginBottom: 6,
              }}
            >
              {product.brand} • {translateCategory(product.category)}
            </div>
            <h1 style={{ fontSize: 28, fontWeight: 800, color: '#111827', lineHeight: 1.25 }}>
              {primaryTitle}
            </h1>
            {secondaryTitle && (
              <p style={{ fontSize: 16, color: '#4b5563', marginTop: 6, fontWeight: 600 }}>
                {secondaryTitle}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                gap: 12,
                marginTop: 18,
                paddingBottom: 18,
                borderBottom: '1px solid #e5e7eb',
              }}
            >
              <span style={{ fontSize: 32, fontWeight: 800, color: '#111827' }}>
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              {product.mrp && product.mrp > product.price && (
                <span style={{ fontSize: 18, color: '#9ca3af', textDecoration: 'line-through' }}>
                  ₹{Number(product.mrp).toLocaleString('en-IN')}
                </span>
              )}
              {savings > 0 && (
                <span
                  style={{
                    background: '#fef3c7',
                    color: '#b45309',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '4px 8px',
                    borderRadius: 4,
                  }}
                >
                  {t.product.save} ₹{savings.toLocaleString('en-IN')}
                </span>
              )}
              <span style={{ fontSize: 13, color: '#6b7280' }}>
                {t.product.per} {product.unit}
              </span>
            </div>

            <p style={{ fontSize: 14.5, color: '#374151', lineHeight: 1.65, marginTop: 16 }}>
              {product.description}
            </p>

            <div
              style={{
                marginTop: 16,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 13,
                fontWeight: 700,
                color: product.stock > 0 ? '#288937' : '#dc2626',
              }}
            >
              <CheckCircle2 size={16} />
              <span>
                {product.stock > 0
                  ? `${t.product.inStock} (${product.stock} ${t.product.available})`
                  : t.product.currentlyOutOfStock}
              </span>
            </div>

            {/* Quantity & CTA Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 22, flexWrap: 'wrap' }}>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  border: '1px solid #d1d5db',
                  borderRadius: 4,
                  height: 44,
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={{ width: 40, height: '100%', border: 'none', background: '#f9fafb' }}
                  aria-label="Decrease quantity"
                >
                  <Minus size={15} style={{ margin: '0 auto' }} />
                </button>
                <span style={{ padding: '0 16px', fontWeight: 700, fontSize: 15 }}>{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  style={{ width: 40, height: '100%', border: 'none', background: '#f9fafb' }}
                  aria-label="Increase quantity"
                >
                  <Plus size={15} style={{ margin: '0 auto' }} />
                </button>
              </div>

              <button
                type="button"
                className="btn-add-cart"
                style={{ height: 44, padding: '0 26px', flex: 'none', fontSize: 13 }}
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, quantity, true)}
              >
                <ShoppingCart size={16} />
                <span>{t.product.addToCart}</span>
              </button>

              <button
                type="button"
                className="btn-buy-outline"
                style={{ height: 44, padding: '0 26px', fontSize: 13 }}
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
              >
                {t.product.buyNow}
              </button>
            </div>

            {/* Specifications Table */}
            {product.specifications && product.specifications.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <h3
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    marginBottom: 10,
                  }}
                >
                  {t.product.keySpecifications}
                </h3>
                <div style={{ border: '1px solid #e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
                  {product.specifications.map((spec, idx) => (
                    <div
                      key={spec.label}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1.4fr',
                        padding: '10px 14px',
                        fontSize: 13.5,
                        background: idx % 2 === 0 ? '#f9fafb' : '#ffffff',
                        borderBottom:
                          idx < product.specifications.length - 1 ? '1px solid #e5e7eb' : 'none',
                      }}
                    >
                      <span style={{ fontWeight: 600, color: '#4b5563' }}>{spec.label}</span>
                      <span style={{ fontWeight: 600, color: '#111827' }}>{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                gap: 20,
                marginTop: 22,
                paddingTop: 18,
                borderTop: '1px solid #e5e7eb',
                fontSize: 12.5,
                color: '#4b5563',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} color="#288937" /> {t.product.onlineAndCod}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Truck size={16} color="#288937" /> {t.product.freeDeliveryNote}
              </span>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {related.length > 0 && (
          <section>
            <div className="section-header-bar">
              <h2 className="section-heading-upper">{t.product.relatedProducts}</h2>
            </div>
            <div className="products-grid">
              {related.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <style>{`
        @media (max-width: 860px) {
          .product-detail-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}
