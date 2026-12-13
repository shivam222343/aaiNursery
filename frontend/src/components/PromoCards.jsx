import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

export default function PromoCards() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const PROMO_CARDS = [
    {
      eyebrow: t.promo.eyebrow1,
      title: t.promo.title1,
      image: '/images/hero-tiller.jpg',
      targetUrl: '/shop?category=Power%20Tiller',
    },
    {
      eyebrow: t.promo.eyebrow2,
      title: t.promo.title2,
      image: '/images/hero-brushcutter.jpg',
      targetUrl: '/shop?category=Brush%20Cutter',
    },
    {
      eyebrow: t.promo.eyebrow3,
      title: t.promo.title3,
      image: '/images/promo-chainsaw.jpg',
      targetUrl: '/shop?category=Chainsaw',
    },
  ];

  return (
    <section className="promo-cards-section">
      <div className="container">
        <div className="promo-cards-grid">
          {PROMO_CARDS.map((card, idx) => (
            <motion.div
              key={card.eyebrow}
              className="promo-card"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              onClick={() => navigate(card.targetUrl)}
            >
              <img src={card.image} alt={card.title} className="promo-card-img" />
              <div className="promo-card-scrim" />
              <div className="promo-card-inner-frame" />

              <div className="promo-card-content">
                <span className="promo-card-eyebrow">{card.eyebrow}</span>
                <h3 className="promo-card-title">{card.title}</h3>
                <button
                  type="button"
                  className="promo-shop-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(card.targetUrl);
                  }}
                >
                  {t.promo.shopNow}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
