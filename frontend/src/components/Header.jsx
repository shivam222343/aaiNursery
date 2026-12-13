import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  ChevronRight,
  PhoneCall,
  Menu,
  User,
  ShoppingCart,
  LogOut,
  Package,
  X,
  Globe,
  Check,
  LayoutDashboard,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

const SEARCH_CATEGORY_GROUPS = [
  {
    groupKey: 'accessoriesTools',
    items: [
      { label: 'Paddy Thresher', value: 'Accessories & Tools', searchHint: 'Paddy Thresher' },
      { label: 'Spare parts', value: 'Accessories & Tools', searchHint: 'Spare parts' },
      { label: 'Engine 144F', value: 'Accessories & Tools', searchHint: '144F' },
    ],
  },
  {
    groupKey: 'all',
    items: [
      { label: 'All Products', value: 'All' },
      { label: 'Fruit Plants', value: 'Fruit Plants' },
      { label: 'Flowering Plants', value: 'Flowering Plants' },
      { label: 'Vegetable Seedlings', value: 'Vegetable Seedlings' },
      { label: 'Nursery Supplies', value: 'Nursery Supplies' },
      { label: 'Power Tiller', value: 'Power Tiller' },
      { label: 'Brush Cutter', value: 'Brush Cutter' },
      { label: 'Chainsaw', value: 'Chainsaw' },
      { label: 'Water Pump', value: 'Water Pump' },
      { label: 'Sprayer Pump', value: 'Sprayer Pump' },
      { label: 'Climbing Machine', value: 'Climbing Machine' },
      { label: 'Generator', value: 'Generator' },
    ],
  },
];

const MEGA_CATEGORIES = [
  { labelKey: 'Fruit Plants & Grafts', category: 'Fruit Plants' },
  { labelKey: 'Flowering & Garden Plants', category: 'Flowering Plants' },
  { labelKey: 'Vegetable Pro-Tray Seedlings', category: 'Vegetable Seedlings' },
  { labelKey: 'Nursery Soil & Compost', category: 'Nursery Supplies' },
  { labelKey: 'Power Tillers & Weeders', category: 'Power Tiller' },
  { labelKey: 'Brush Cutters', category: 'Brush Cutter' },
  { labelKey: 'Chainsaws & Wood Cutters', category: 'Chainsaw' },
  { labelKey: 'Agricultural Water Pumps', category: 'Water Pump' },
  { labelKey: 'HTP & Orchard Sprayer Pumps', category: 'Sprayer Pump' },
  { labelKey: 'Tree Climbing Machines', category: 'Climbing Machine' },
  { labelKey: 'Portable Farm Generators', category: 'Generator' },
  { labelKey: 'Accessories & Spare Parts', category: 'Accessories & Tools' },
];

const BRANDS_LIST = ['Aai Nursery', 'STIHL', 'Honda', 'Neptune', 'KisanKraft', 'Aai Organics'];

export default function Header() {
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal, logout } = useAuth();
  const { itemCount, setDrawerOpen } = useCart();
  const { lang, setLanguage, t, languages, translateCategory } = useLanguage();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showUpperHeader, setShowUpperHeader] = useState(true);
  const [upperHeight, setUpperHeight] = useState(80);

  const upperBarRef = useRef(null);
  const lastScrollYRef = useRef(0);
  const searchWrapRef = useRef(null);
  const browseRef = useRef(null);
  const brandsRef = useRef(null);
  const accountRef = useRef(null);
  const langRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setCatDropdownOpen(false);
      }
      if (browseRef.current && !browseRef.current.contains(e.target)) {
        setBrowseOpen(false);
      }
      if (brandsRef.current && !brandsRef.current.contains(e.target)) {
        setBrandsOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setAccountOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target)) {
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('search', searchTerm.trim());
    if (selectedCategory && selectedCategory !== 'All') params.set('category', selectedCategory);
    setCatDropdownOpen(false);
    navigate(`/shop?${params.toString()}`);
  };

  const handleSelectSearchCategory = (item) => {
    setSelectedCategory(item.value);
    setCatDropdownOpen(false);
    if (item.searchHint) {
      navigate(`/shop?category=${encodeURIComponent(item.value)}&search=${encodeURIComponent(item.searchHint)}`);
    } else if (item.value !== 'All') {
      navigate(`/shop?category=${encodeURIComponent(item.value)}`);
    }
  };

  const currentLangObj = languages.find((l) => l.code === lang) || languages[0];

  useEffect(() => {
    const updateHeight = () => {
      if (upperBarRef.current) {
        setUpperHeight(upperBarRef.current.offsetHeight);
      }
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    return () => window.removeEventListener('resize', updateHeight);
  }, [lang]);

  useEffect(() => {
    const handleScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollYRef.current;

      if (currentY <= 40) {
        setShowUpperHeader(true);
      } else if (delta > 8 && currentY > 90 && !catDropdownOpen && !mobileMenuOpen) {
        setShowUpperHeader(false);
      } else if (delta < -6) {
        setShowUpperHeader(true);
      }

      lastScrollYRef.current = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [catDropdownOpen, mobileMenuOpen]);

  return (
    <header
      className="site-header"
      style={{
        transform: showUpperHeader ? 'translateY(0)' : `translateY(-${upperHeight}px)`,
      }}
    >
      <div
        ref={upperBarRef}
        className={`header-upper-bar ${showUpperHeader ? '' : 'is-hidden'}`}
      >
        <div className="container">
          <div className="header-main">
          {/* Official Brand Logo from Assets */}
          <Link to="/" className="brand-logo-link" aria-label="Aai Nursery & Sheti Avajare Home">
            <img
              src="/logo.svg"
              alt="Aai Nursery & Sheti Avajare Logo"
              style={{ height: 56, width: 'auto', objectFit: 'contain', flexShrink: 0 }}
            />
            <div className="brand-badge" style={{ marginLeft: 8 }}>
              <span className="brand-wordmark-mr">{t.brandName}</span>
              <span className="brand-sub-pill">{t.brandSub}</span>
            </div>
          </Link>

          {/* Search Bar with Integrated Category Dropdown */}
          <div className="header-search-wrap" ref={searchWrapRef}>
            <form className="header-search-form" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                className="header-search-input"
                placeholder={t.searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                aria-label={t.searchPlaceholder}
              />

              <button
                type="button"
                className="header-cat-select-btn"
                onClick={() => setCatDropdownOpen((prev) => !prev)}
                aria-expanded={catDropdownOpen}
              >
                <span>
                  {selectedCategory === 'All'
                    ? t.selectCategory
                    : translateCategory(selectedCategory)}
                </span>
                <ChevronDown size={14} />
              </button>

              <button type="submit" className="header-search-submit" aria-label="Search">
                <Search size={18} />
              </button>
            </form>

            <AnimatePresence>
              {catDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.15 }}
                  className="search-cat-dropdown"
                >
                  {SEARCH_CATEGORY_GROUPS.map((grp) => (
                    <div key={grp.groupKey}>
                      <div className="search-cat-group-title">{t.catGroups[grp.groupKey]}</div>
                      {grp.items.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          className={`search-cat-item ${
                            selectedCategory === item.label ? 'active' : ''
                          }`}
                          onClick={() => handleSelectSearchCategory(item)}
                        >
                          {translateCategory(item.label)}
                        </button>
                      ))}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Support Phone + Shopping Cart Pill */}
          <div className="header-right-actions">
            <a href="tel:+919859994998" className="support-phone-box">
              <PhoneCall size={26} strokeWidth={1.6} className="support-phone-icon" />
              <div className="support-phone-text">
                <span className="support-label">{t.callForSupport}</span>
                <span className="support-number">+91 98599 94998</span>
              </div>
            </a>

            <button
              type="button"
              className="header-cart-pill"
              onClick={() => setDrawerOpen(true)}
            >
              <ShoppingCart size={15} />
              <span className="cart-pill-label">{t.shoppingCart}</span>
              {itemCount > 0 && <span className="cart-count-badge">{itemCount}</span>}
            </button>

            <button
              type="button"
              className="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
          </div>
        </div>
      </div>

      {/* Secondary Nav Bar */}
      <nav className={`header-nav-bar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="container">
          <div className="header-nav-inner">
            <div className="header-nav-left">
              {/* Green BROWSE CATEGORIES Button + Mega Menu */}
              <div className="browse-cat-wrapper" ref={browseRef}>
                <button
                  type="button"
                  className="browse-cat-btn"
                  onClick={() => setBrowseOpen((prev) => !prev)}
                >
                  <span className="browse-cat-btn-label">
                    <Menu size={16} />
                    <span>{t.browseCategories}</span>
                  </span>
                  <ChevronDown size={15} />
                </button>

                <AnimatePresence>
                  {browseOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="browse-mega-menu"
                    >
                      {MEGA_CATEGORIES.map((cat) => (
                        <button
                          key={cat.labelKey}
                          type="button"
                          className="browse-mega-item"
                          onClick={() => {
                            setBrowseOpen(false);
                            setMobileMenuOpen(false);
                            navigate(`/shop?category=${encodeURIComponent(cat.category)}`);
                          }}
                        >
                          <span>{t.megaCategories[cat.labelKey] || cat.labelKey}</span>
                          <ChevronRight size={14} color="#9ca3af" />
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <ul className="nav-links-list">
                <li className="nav-link-item" ref={brandsRef}>
                  <button
                    type="button"
                    className="nav-link-btn"
                    onClick={() => setBrandsOpen((prev) => !prev)}
                  >
                    <span>{t.shopByBrands}</span>
                    <ChevronDown size={13} />
                  </button>
                  <AnimatePresence>
                    {brandsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        className="brands-dropdown"
                      >
                        {BRANDS_LIST.map((b) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => {
                              setBrandsOpen(false);
                              setMobileMenuOpen(false);
                              navigate(`/shop?brand=${encodeURIComponent(b)}`);
                            }}
                          >
                            {b}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>

                <li className="nav-link-item">
                  <button
                    type="button"
                    className="nav-link-btn"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/shop?tab=top_sellers');
                    }}
                  >
                    {t.popularProducts}
                  </button>
                </li>

                <li className="nav-link-item">
                  <button
                    type="button"
                    className="nav-link-btn"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/shop?category=Accessories%20%26%20Tools');
                    }}
                  >
                    {t.accessoriesTools}
                  </button>
                </li>

                <li className="nav-link-item">
                  <button
                    type="button"
                    className="nav-link-btn"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/shop?productType=plant');
                    }}
                  >
                    {t.nurseryPlants}
                  </button>
                </li>
              </ul>
            </div>

            {/* Right: Globe Language Switcher + MY ACCOUNT */}
            <div className="header-nav-right">
              <div className="lang-switcher-wrap" ref={langRef}>
                <button
                  type="button"
                  className="lang-switcher-btn"
                  onClick={() => setLangOpen((prev) => !prev)}
                  aria-label="Change language"
                  aria-expanded={langOpen}
                >
                  <Globe size={15} color="#288937" />
                  <span>{currentLangObj.nativeLabel}</span>
                  <ChevronDown size={13} />
                </button>

                <AnimatePresence>
                  {langOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.15 }}
                      className="lang-dropdown"
                    >
                      {languages.map((item) => (
                        <button
                          key={item.code}
                          type="button"
                          className={`lang-option ${lang === item.code ? 'active' : ''}`}
                          onClick={() => {
                            setLanguage(item.code);
                            setLangOpen(false);
                            setMobileMenuOpen(false);
                          }}
                        >
                          <span>
                            {item.nativeLabel}
                            {item.code !== 'en' ? ` (${item.label})` : ''}
                          </span>
                          {lang === item.code && <Check size={14} color="#288937" />}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="account-nav-wrap" ref={accountRef}>
                {!isAuthenticated ? (
                  <button
                    type="button"
                    className="my-account-btn"
                    onClick={() => openAuthModal(t.auth.accountPrompt)}
                  >
                    <User size={15} />
                    <span>{t.myAccount}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="my-account-btn"
                      onClick={() => setAccountOpen((prev) => !prev)}
                    >
                      <User size={15} />
                      <span>{user?.name?.split(' ')[0]?.toUpperCase() || t.myAccount}</span>
                      {user?.role === 'admin' && (
                        <span className="admin-role-tag">{t.adminBadge}</span>
                      )}
                      <ChevronDown size={13} />
                    </button>
                    <AnimatePresence>
                      {accountOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 6 }}
                          className="account-dropdown"
                        >
                          <div className="account-dropdown-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                              <span style={{ fontWeight: 700, fontSize: 13 }}>{user?.name}</span>
                              {user?.role === 'admin' && (
                                <span className="admin-role-tag">{t.adminBadge}</span>
                              )}
                            </div>
                            <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>{user?.email}</div>
                          </div>
                          {user?.role === 'admin' && (
                            <button
                              type="button"
                              className="account-dropdown-item"
                              onClick={() => {
                                setAccountOpen(false);
                                setMobileMenuOpen(false);
                                navigate('/admin');
                              }}
                            >
                              <LayoutDashboard size={15} color="#288937" />
                              <span style={{ fontWeight: 700, color: '#288937' }}>
                                {t.adminDashboard}
                              </span>
                            </button>
                          )}
                          <button
                            type="button"
                            className="account-dropdown-item"
                            onClick={() => {
                              setAccountOpen(false);
                              setMobileMenuOpen(false);
                              navigate('/orders');
                            }}
                          >
                            <Package size={15} />
                            <span>{t.myOrders}</span>
                          </button>
                          <button
                            type="button"
                            className="account-dropdown-item"
                            onClick={() => {
                              setAccountOpen(false);
                              logout();
                            }}
                          >
                            <LogOut size={15} />
                            <span>{t.signOut}</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
