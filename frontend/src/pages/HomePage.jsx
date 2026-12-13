import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import HeroCarousel from '../components/HeroCarousel';
import CategoryCircles from '../components/CategoryCircles';
import PromoCards from '../components/PromoCards';
import ProductCard from '../components/ProductCard';
import BrandLogoSlider from '../components/BrandLogoSlider';
import { TrustStrip } from '../components/Footer';
import api from '../services/api';
import { FALLBACK_PRODUCTS } from '../data/fallbackCatalog';
import { useLanguage } from '../context/LanguageContext';

export default function HomePage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('featured');
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [nurseryPlants, setNurseryPlants] = useState([]);
  const [loading, setLoading] = useState(true);

  const TABS = [
    { key: 'featured', label: t.home.tabFeatured },
    { key: 'new', label: t.home.tabNew },
    { key: 'top_sellers', label: t.home.tabTopSellers },
  ];

  useEffect(() => {
    let active = true;
    async function loadRecommended() {
      setLoading(true);
      try {
        const { data } = await api.get(`/products?tab=${activeTab}&limit=8`);
        if (active && data.success) {
          setRecommendedProducts(data.products || []);
        }
      } catch {
        if (active) {
          const filtered = FALLBACK_PRODUCTS.filter((p) =>
            activeTab === 'new'
              ? p.isNewArrival
              : activeTab === 'top_sellers'
              ? p.isTopSeller
              : p.isFeatured
          );
          setRecommendedProducts(filtered.slice(0, 8));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadRecommended();
    return () => {
      active = false;
    };
  }, [activeTab]);

  useEffect(() => {
    let active = true;
    async function loadPlants() {
      try {
        const { data } = await api.get('/products?productType=plant&limit=4');
        if (active && data.success) {
          setNurseryPlants(data.products || []);
        }
      } catch {
        if (active) {
          setNurseryPlants(FALLBACK_PRODUCTS.filter((p) => p.productType === 'plant').slice(0, 4));
        }
      }
    }
    loadPlants();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <HeroCarousel />
      <CategoryCircles />
      <PromoCards />

      {/* AAI NURSERY RECOMMENDED */}
      <section className="recommended-section">
        <div className="container">
          <div className="section-header-bar">
            <h2 className="section-heading-upper">{t.home.recommendedTitle}</h2>
            <div className="section-tabs">
              {TABS.map((tabItem) => (
                <button
                  key={tabItem.key}
                  type="button"
                  className={`section-tab-btn ${activeTab === tabItem.key ? 'active' : ''}`}
                  onClick={() => setActiveTab(tabItem.key)}
                >
                  {tabItem.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="products-grid">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  style={{
                    height: 360,
                    borderRadius: 4,
                    background: '#f3f4f6',
                    border: '1px solid #e5e7eb',
                  }}
                />
              ))}
            </div>
          ) : recommendedProducts.length > 0 ? (
            <div className="products-grid">
              {recommendedProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div
              style={{
                padding: '36px 20px',
                textAlign: 'center',
                border: '1px dashed #d1d5db',
                borderRadius: 6,
                color: '#6b7280',
              }}
            >
              {t.home.noProducts}
            </div>
          )}

          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <Link
              to="/shop"
              className="promo-shop-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 28px' }}
            >
              <span>{t.home.viewAllProducts}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      {/* Dedicated Nursery Plants & Saplings Highlight */}
      {nurseryPlants.length > 0 && (
        <section style={{ paddingBottom: 56 }}>
          <div className="container">
            <div className="section-header-bar">
              <h2 className="section-heading-upper">{t.home.nurserySectionTitle}</h2>
              <Link
                to="/shop?productType=plant"
                style={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#288937',
                  textTransform: 'uppercase',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span>{t.home.allPlants}</span>
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="products-grid">
              {nurseryPlants.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      <BrandLogoSlider />
      <TrustStrip />
    </main>
  );
}
