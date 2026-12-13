import React, { useState, useEffect } from 'react';
import { ChevronUp } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

export default function FloatingWidgets() {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const { toast } = useCart();
  const { t } = useLanguage();
  const whatsappNumber = import.meta.env.VITE_WHATSAPP_NUMBER || '919859994998';

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 240);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {toast && <div className="toast-banner">{toast}</div>}

      <a
        href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
          'Namaskar! I want information about Aai Nursery plants & Sheti Avajare.'
        )}`}
        target="_blank"
        rel="noreferrer"
        className="whatsapp-float-btn"
      >
        <WhatsAppIcon size={19} />
        <span>{t.floating.chatWithUs}</span>
      </a>

      <button
        type="button"
        className="scroll-top-btn"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        style={{ opacity: showScrollTop ? 1 : 0.85 }}
      >
        <ChevronUp size={18} />
      </button>
    </>
  );
}
