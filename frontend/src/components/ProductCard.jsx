import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { addToCart, requireLoginToBuy } = useCart();
  const { lang, t, translateCategory } = useLanguage();

  const discountPercent =
    product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleBuyNow = (e) => {
    e.preventDefault();
    e.stopPropagation();
    requireLoginToBuy(() => {
      navigate('/checkout', {
        state: {
          buyNowItem: {
            product,
            quantity: 1,
          },
        },
      });
    });
  };

  const primaryTitle =
    (lang === 'mr' || lang === 'hi') && product.marathiName
      ? product.marathiName
      : product.name;
  const secondaryTitle =
    (lang === 'mr' || lang === 'hi') && product.marathiName
      ? product.name
      : product.marathiName;

  return (
    <motion.div
      className="product-card"
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.28 }}
    >
      <Link to={`/product/${product.slug}`} className="product-card-img-wrap">
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {discountPercent > 0 && (
          <span className="product-discount-badge">
            {discountPercent}% {t.product.off}
          </span>
        )}
        <img
          src={product.images?.[0] || '/images/prod-tiller.jpg'}
          alt={primaryTitle}
          className="product-card-img"
          loading="lazy"
        />
      </Link>

      <div className="product-card-body">
        <div className="product-card-meta">
          {translateCategory(product.category)} • {product.brand}
        </div>
        <Link to={`/product/${product.slug}`} className="product-card-title">
          {primaryTitle}
        </Link>
        {secondaryTitle && <div className="product-card-marathi">{secondaryTitle}</div>}

        <div className="product-price-row">
          <span className="product-price-now">
            ₹{Number(product.price).toLocaleString('en-IN')}
          </span>
          {product.mrp && product.mrp > product.price && (
            <span className="product-price-mrp">
              ₹{Number(product.mrp).toLocaleString('en-IN')}
            </span>
          )}
          <span className="product-unit-tag">/ {product.unit || 'Unit'}</span>
        </div>

        <div className="product-card-actions">
          <button
            type="button"
            className="btn-add-cart"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1, true)}
          >
            <ShoppingCart size={14} />
            <span>{product.stock > 0 ? t.product.addToCart : t.product.outOfStock}</span>
          </button>
          <button
            type="button"
            className="btn-buy-outline"
            disabled={product.stock <= 0}
            onClick={handleBuyNow}
          >
            {t.product.buyNow}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
