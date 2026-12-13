import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

const SLIDES = [
  {
    id: 'aai-tiller',
    variant: 'green',
    useAaiBranding: true,
    image: '/images/hero-tiller.jpg',
    targetUrl: '/shop?category=Power%20Tiller',
  },
  {
    id: 'stihl-brushcutter',
    variant: 'cream',
    brandTitle: 'STIHL',
    image: '/images/hero-brushcutter.jpg',
    targetUrl: '/shop?category=Brush%20Cutter',
  },
  {
    id: 'aai-nursery-plants',
    variant: 'nursery',
    image: '/images/hero-nursery.jpg',
    targetUrl: '/shop?productType=plant',
  },
];

function PayViaStrip({ light = false, label, codLabel }) {
  return (
    <div className={light ? 'hero-payvia-bar-light' : 'hero-payvia-bar'}>
      <span className={light ? 'payvia-tag-orange' : 'payvia-tag'}>{label}</span>
      <span className="payvia-chip">RuPay</span>
      <span className="payvia-chip">UPI</span>
      <span className="payvia-chip">VISA</span>
      <span className="payvia-chip">MC</span>
      <span className="payvia-chip">{codLabel}</span>
    </div>
  );
}

export default function HeroCarousel() {
  const [current, setCurrent] = useState(0);
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => setCurrent((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const nextSlide = () => setCurrent((prev) => (prev + 1) % SLIDES.length);

  const slide = SLIDES[current];

  return (
    <section className="hero-section">
      <div className="container">
        <div className="hero-carousel-box">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0.35 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0.35 }}
              transition={{ duration: 0.4 }}
              className="hero-slide"
            >
              {slide.variant === 'cream' ? (
                <div className="hero-slide-cream">
                  <div className="hero-cream-photo-wrap">
                    <img
                      src={slide.image}
                      alt="Brush cutter in agricultural field"
                      className="hero-cream-photo"
                    />
                  </div>
                  <div className="hero-diagonal-orange" />

                  <div className="hero-cream-right">
                    <div className="hero-stihl-badge">{slide.brandTitle}</div>
                    <div>
                      <h1 className="hero-headline-dark">
                        {t.hero.slide2TitlePrefix}{' '}
                        <span className="hero-headline-num">1</span>{' '}
                        <br />
                        {t.hero.slide2TitleSuffix}
                      </h1>
                      <button
                        type="button"
                        className="hero-cta-orange"
                        onClick={() => navigate(slide.targetUrl)}
                      >
                        {t.hero.shopToday}
                      </button>
                      <div>
                        <PayViaStrip light label={t.hero.payVia} codLabel={t.hero.codChip} />
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="hero-slide-green">
                  <img
                    src={slide.image}
                    alt={slide.brandTitle || t.hero.nurseryBrandTitle}
                    className="hero-slide-bg-img"
                  />
                  <div className="hero-green-overlay" />

                  <div className="hero-green-content">
                    <div className="hero-brand-pill">
                      {slide.variant === 'nursery' || slide.useAaiBranding ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <img
                            src="/logo.svg"
                            alt="Aai Nursery Logo"
                            style={{ width: 52, height: 48, objectFit: 'contain' }}
                          />
                          <div>
                            <div className="hero-brand-pill-title">{t.hero.nurseryBrandTitle}</div>
                            <div className="hero-brand-pill-sub" style={{ textAlign: 'left' }}>
                              {slide.variant === 'nursery' ? t.hero.nurseryBrandSub : t.brandSub}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="hero-brand-pill-title">{slide.brandTitle}</span>
                          <span className="hero-brand-pill-sub">{slide.brandSub}</span>
                        </>
                      )}
                    </div>

                    <div className="hero-text-block">
                      <h1 className="hero-headline-mr">
                        {slide.variant === 'nursery' ? (
                          <>
                            {t.hero.slide3TitlePrefix}{' '}
                            <span className="hero-headline-num">1</span>
                            <br />
                            {t.hero.slide3TitleSuffix}
                          </>
                        ) : (
                          <>
                            {t.hero.slide1TitlePrefix}{' '}
                            <span className="hero-headline-num">1</span>
                            <br />
                            {t.hero.slide1TitleSuffix}
                          </>
                        )}
                      </h1>
                      <button
                        type="button"
                        className="hero-cta-amber"
                        onClick={() => navigate(slide.targetUrl)}
                      >
                        {t.hero.shopToday}
                      </button>
                      <div>
                        <PayViaStrip label={t.hero.payVia} codLabel={t.hero.codChip} />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            className="hero-arrow-btn hero-arrow-prev"
            onClick={prevSlide}
            aria-label="Previous Banner"
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            className="hero-arrow-btn hero-arrow-next"
            onClick={nextSlide}
            aria-label="Next Banner"
          >
            <ChevronRight size={18} />
          </button>

          <div className="hero-dots">
            {SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`hero-dot ${idx === current ? 'active' : ''}`}
                onClick={() => setCurrent(idx)}
                aria-label={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
