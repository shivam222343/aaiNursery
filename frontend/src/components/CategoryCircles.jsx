import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useLanguage } from '../context/LanguageContext';

const CIRCLE_CATEGORIES = [
  {
    key: 'Power Tiller',
    image: '/images/prod-tiller.jpg',
    category: 'Power Tiller',
  },
  {
    key: 'Brush Cutter',
    image: '/images/prod-brushcutter.jpg',
    category: 'Brush Cutter',
  },
  {
    key: 'Chainsaw',
    image: '/images/prod-chainsaw.jpg',
    category: 'Chainsaw',
  },
  {
    key: 'Water Pump',
    image: '/images/prod-waterpump.jpg',
    category: 'Water Pump',
  },
  {
    key: 'Sprayer Pump',
    image: '/images/prod-sprayer.jpg',
    category: 'Sprayer Pump',
  },
  {
    key: 'Fruit Plants',
    image: '/images/prod-mango.jpg',
    category: 'Fruit Plants',
  },
  {
    key: 'Generator',
    image: '/images/prod-generator.jpg',
    category: 'Generator',
  },
  {
    key: 'ACCESSORIES',
    image: '/images/prod-accessories.jpg',
    category: 'Accessories & Tools',
  },
];

export default function CategoryCircles() {
  const navigate = useNavigate();
  const { translateCategory } = useLanguage();

  return (
    <section className="circle-categories-section">
      <div className="container">
        <div className="circle-categories-grid">
          {CIRCLE_CATEGORIES.map((item, idx) => (
            <motion.button
              key={item.key}
              type="button"
              className="circle-cat-card"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              onClick={() => navigate(`/shop?category=${encodeURIComponent(item.category)}`)}
            >
              <div className="circle-cat-ring">
                <img src={item.image} alt={translateCategory(item.key)} />
              </div>
              <span className="circle-cat-label">{translateCategory(item.key)}</span>
            </motion.button>
          ))}
        </div>
      </div>
    </section>
  );
}
