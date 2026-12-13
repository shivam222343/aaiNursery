import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const uploadedLogoModules = import.meta.glob(
  '../../Assets/**/*.{png,jpg,jpeg,svg,webp}',
  { eager: true, import: 'default' }
);

function formatBrandTitle(filePath) {
  const filename = filePath.split('/').pop() || '';
  const base = filename.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

const DEFAULT_BRAND_CARDS = [
  { name: 'Aai Nursery', subtitle: 'Certified Saplings & Agro', logo: '/logo.svg' },
  { name: 'STIHL', subtitle: 'Brush Cutters & Chainsaws', logo: null },
  { name: 'Honda', subtitle: 'Agricultural Water Pumps', logo: null },
  { name: 'Neptune', subtitle: 'HTP Sprayer Pumps', logo: null },
  { name: 'KisanKraft', subtitle: 'Tillers & Farm Tools', logo: null },
  { name: 'Aai Organics', subtitle: 'Vermicompost & Cocopeat', logo: '/logo.svg' },
];

export default function BrandLogoSlider() {
  const trackRef = useRef(null);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const uploadedLogos = Object.entries(uploadedLogoModules)
    .filter(([path]) => !path.toLowerCase().includes('green aai nursery emblem'))
    .map(([path, src]) => ({
      name: formatBrandTitle(path),
      subtitle: '',
      logo: src,
    }));

  const items =
    uploadedLogos.length > 0
      ? [{ name: 'Aai Nursery', subtitle: '', logo: '/logo.svg' }, ...uploadedLogos]
      : DEFAULT_BRAND_CARDS;

  let baseSet = [...items];
  while (baseSet.length < 8) {
    baseSet = [...baseSet, ...items];
  }
  const loopItems = [...baseSet, ...baseSet];

  const scrollTrack = (dir) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  return (
    <section className="brand-slider-section">
      <div className="container">
        <div className="section-header-bar">
          <h2 className="section-heading-upper">{t.home.brandsSliderTitle}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="brand-slider-nav-btn"
              onClick={() => scrollTrack(-1)}
              aria-label="Scroll brands left"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              className="brand-slider-nav-btn"
              onClick={() => scrollTrack(1)}
              aria-label="Scroll brands right"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="brand-slider-viewport" ref={trackRef}>
          <div className="brand-slider-track">
            {loopItems.map((brand, idx) => (
              <button
                key={`${brand.name}-${idx}`}
                type="button"
                className="brand-logo-card"
                onClick={() =>
                  navigate(
                    brand.name === 'Aai Nursery'
                      ? '/shop?brand=Aai%20Nursery'
                      : '/shop'
                  )
                }
                title={brand.name}
              >
                {brand.logo ? (
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    className="brand-logo-card-img"
                  />
                ) : (
                  <span className="brand-logo-wordmark">{brand.name}</span>
                )}
                {!brand.logo && brand.subtitle && (
                  <span className="brand-logo-sub">{brand.subtitle}</span>
                )}
                {brand.logo && (
                  <span className="brand-logo-caption">{brand.name}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
