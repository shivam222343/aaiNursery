import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sprout,
  MapPin,
  Phone,
  Mail,
  ShieldCheck,
  Truck,
  CreditCard,
  Headphones,
  Globe,
} from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { useLanguage } from '../context/LanguageContext';

export function TrustStrip() {
  const { t } = useLanguage();

  return (
    <section className="trust-strip-section">
      <div className="container">
        <div className="trust-strip-grid">
          <div className="trust-item">
            <div className="trust-icon-box">
              <Sprout size={22} />
            </div>
            <div>
              <h4>{t.trust.t1Title}</h4>
              <p>{t.trust.t1Desc}</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon-box">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h4>{t.trust.t2Title}</h4>
              <p>{t.trust.t2Desc}</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon-box">
              <CreditCard size={22} />
            </div>
            <div>
              <h4>{t.trust.t3Title}</h4>
              <p>{t.trust.t3Desc}</p>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon-box">
              <Truck size={22} />
            </div>
            <div>
              <h4>{t.trust.t4Title}</h4>
              <p>{t.trust.t4Desc}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <img
                src="/logo.svg"
                alt="Aai Nursery & Sheti Avajare Logo"
                style={{
                  width: 48,
                  height: 45,
                  borderRadius: '50%',
                  objectFit: 'contain',
                  background: '#ffffff',
                  padding: 2,
                  flexShrink: 0,
                }}
              />
              <div>
                <div style={{ color: '#fff', fontWeight: 800, fontSize: 16 }}>
                  {t.brandFull}
                </div>
                <div style={{ fontSize: 11.5, color: '#7ee38d' }}>
                  {t.brandSub}
                </div>
              </div>
            </div>
            <p style={{ fontSize: 13, lineHeight: 1.65, color: '#9ca3af', maxWidth: 320 }}>
              {t.footer.aboutText}
            </p>
            <div className="footer-social-row">
              <a
                href="https://www.instagram.com/krushi_krushna_navghare_/"
                target="_blank"
                rel="noreferrer"
                className="footer-social-btn footer-social-insta"
                aria-label="Instagram"
                title="Instagram"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="http://localhost:5173/"
                className="footer-social-btn"
                aria-label="Website"
                title="Aai Nursery Website"
              >
                <Globe size={17} />
              </a>
              <a
                href="https://wa.me/919859994998"
                target="_blank"
                rel="noreferrer"
                className="footer-social-btn"
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <WhatsAppIcon size={17} />
              </a>
              <a
                href="tel:+919859994998"
                className="footer-social-btn"
                aria-label="Call Support"
                title="Call +91 98599 94998"
              >
                <Phone size={17} />
              </a>
              <a
                href="mailto:support@aainursery.in"
                className="footer-social-btn"
                aria-label="Email"
                title="support@aainursery.in"
              >
                <Mail size={17} />
              </a>
            </div>
          </div>

          <div>
            <h4 className="footer-heading">{t.footer.col1Title}</h4>
            <ul className="footer-links">
              <li>
                <Link to="/shop?category=Fruit%20Plants">{t.megaCategories['Fruit Plants & Grafts']}</Link>
              </li>
              <li>
                <Link to="/shop?category=Vegetable%20Seedlings">
                  {t.categories['Vegetable Seedlings']}
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Power%20Tiller">{t.megaCategories['Power Tillers & Weeders']}</Link>
              </li>
              <li>
                <Link to="/shop?category=Brush%20Cutter">{t.megaCategories['Brush Cutters']}</Link>
              </li>
              <li>
                <Link to="/shop?category=Sprayer%20Pump">
                  {t.categories['Sprayer Pump']} &amp; {t.categories['Water Pump']}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">{t.footer.col2Title}</h4>
            <ul className="footer-links">
              <li>
                <Link to="/shop">{t.footer.browseAll}</Link>
              </li>
              <li>
                <Link to="/orders">{t.footer.trackOrders}</Link>
              </li>
              <li>
                <Link to="/checkout">{t.footer.checkoutDelivery}</Link>
              </li>
              <li>
                <Link to="/shop?category=Accessories%20%26%20Tools">{t.footer.spareParts}</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">{t.footer.col3Title}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <MapPin size={16} color="#7ee38d" style={{ flexShrink: 0, marginTop: 2 }} />
                <span>{t.footer.address}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Phone size={15} color="#7ee38d" />
                <a href="tel:+919859994998">+91 98599 94998</a>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Mail size={15} color="#7ee38d" />
                <span>support@aainursery.in</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Headphones size={15} color="#7ee38d" />
                <span>{t.footer.hours}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {t.footer.rights}
          </span>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <span className="payvia-chip">NetBanking</span>
            <span className="payvia-chip">UPI</span>
            <span className="payvia-chip">RuPay</span>
            <span className="payvia-chip">VISA</span>
            <span className="payvia-chip">{t.hero.codChip}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
