import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import api from '../services/api';
import { FALLBACK_PRODUCTS } from '../data/fallbackCatalog';
import { useLanguage } from '../context/LanguageContext';

export default function ShopPage() {
  const { t, translateCategory } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ categories: [], brands: [] });
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const PRODUCT_TYPES = [
    { value: '', label: t.shop.deptAll },
    { value: 'plant', label: t.shop.deptPlant },
    { value: 'nursery_product', label: t.shop.deptNursery },
    { value: 'equipment', label: t.shop.deptEquipment },
    { value: 'accessory', label: t.shop.deptAccessory },
  ];

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const brand = searchParams.get('brand') || '';
  const productType = searchParams.get('productType') || '';
  const tab = searchParams.get('tab') || '';
  const sort = searchParams.get('sort') || 'featured';

  useEffect(() => {
    api
      .get('/products/meta')
      .then(({ data }) => {
        if (data.success) {
          setMeta({ categories: data.categories || [], brands: data.brands || [] });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category) params.set('category', category);
        if (brand) params.set('brand', brand);
        if (productType) params.set('productType', productType);
        if (tab) params.set('tab', tab);
        if (sort) params.set('sort', sort);
        params.set('limit', '40');

        const { data } = await api.get(`/products?${params.toString()}`);
        if (active && data.success) {
          setProducts(data.products || []);
          setTotal(data.pagination?.total || 0);
        }
      } catch {
        if (active) {
          const filtered = FALLBACK_PRODUCTS.filter((p) => {
            if (category && p.category.toLowerCase() !== category.toLowerCase()) return false;
            if (brand && p.brand.toLowerCase() !== brand.toLowerCase()) return false;
            if (productType && p.productType !== productType) return false;
            if (tab === 'new' && !p.isNewArrival) return false;
            if (tab === 'featured' && !p.isFeatured) return false;
            if (tab === 'top_sellers' && !p.isTopSeller) return false;
            if (search) {
              const q = search.toLowerCase();
              return (
                p.name.toLowerCase().includes(q) ||
                p.category.toLowerCase().includes(q) ||
                p.brand.toLowerCase().includes(q)
              );
            }
            return true;
          });
          setProducts(filtered);
          setTotal(filtered.length);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, brand, productType, tab, sort]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const hasFilters = Boolean(search || category || brand || productType || tab);

  const pageHeading = category
    ? translateCategory(category)
    : brand || (productType === 'plant' ? t.shop.nurseryPlantsTitle : t.shop.allProductsTitle);

  return (
    <main style={{ padding: '28px 0 60px' }}>
      <div className="container">
        {/* Top Bar */}
        <div className="section-header-bar">
          <div>
            <h1 className="section-heading-upper">{pageHeading}</h1>
            <p style={{ fontSize: 13, color: '#6b7280', marginTop: 3 }}>
              {t.shop.showing} {products.length} {t.shop.of} {total} {t.shop.items}
              {search ? ` (${t.shop.matching}: "${search}")` : ''}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                style={{
                  border: '1px solid #d1d5db',
                  background: '#fff',
                  padding: '8px 12px',
                  borderRadius: 4,
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <X size={14} />
                <span>{t.shop.clearFilters}</span>
              </button>
            )}

            <select
              value={sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="form-control"
              style={{ width: 'auto', height: 38, fontSize: 13 }}
              aria-label="Sort products"
            >
              <option value="featured">{t.shop.sortFeatured}</option>
              <option value="price_asc">{t.shop.sortPriceAsc}</option>
              <option value="price_desc">{t.shop.sortPriceDesc}</option>
              <option value="newest">{t.shop.sortNewest}</option>
              <option value="rating">{t.shop.sortRating}</option>
            </select>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '250px 1fr',
            gap: 26,
            alignItems: 'start',
          }}
          className="shop-layout-grid"
        >
          {/* Sidebar Filters */}
          <aside
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 4,
              padding: 18,
              background: '#ffffff',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontWeight: 800,
                fontSize: 13,
                textTransform: 'uppercase',
                marginBottom: 16,
                paddingBottom: 10,
                borderBottom: '1px solid #f0f0f0',
              }}
            >
              <SlidersHorizontal size={15} color="#288937" />
              <span>{t.shop.filterCatalog}</span>
            </div>

            <div style={{ marginBottom: 20 }}>
              <div className="form-label" style={{ marginBottom: 8 }}>
                {t.shop.department}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {PRODUCT_TYPES.map((pt) => (
                  <button
                    key={pt.value || 'all'}
                    type="button"
                    onClick={() => updateFilter('productType', pt.value)}
                    style={{
                      textAlign: 'left',
                      background: productType === pt.value ? '#eef9f0' : 'transparent',
                      color: productType === pt.value ? '#288937' : '#374151',
                      fontWeight: productType === pt.value ? 700 : 500,
                      border: 'none',
                      padding: '6px 8px',
                      borderRadius: 4,
                      fontSize: 13,
                    }}
                  >
                    {pt.label}
                  </button>
                ))}
              </div>
            </div>

            {meta.categories.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  {t.shop.categoriesLabel}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <button
                    type="button"
                    onClick={() => updateFilter('category', '')}
                    style={{
                      textAlign: 'left',
                      background: !category ? '#eef9f0' : 'transparent',
                      color: !category ? '#288937' : '#374151',
                      fontWeight: !category ? 700 : 500,
                      border: 'none',
                      padding: '5px 8px',
                      borderRadius: 4,
                      fontSize: 13,
                    }}
                  >
                    {t.shop.allCategories}
                  </button>
                  {meta.categories.map((cat) => (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => updateFilter('category', cat.name)}
                      style={{
                        textAlign: 'left',
                        background: category === cat.name ? '#eef9f0' : 'transparent',
                        color: category === cat.name ? '#288937' : '#374151',
                        fontWeight: category === cat.name ? 700 : 500,
                        border: 'none',
                        padding: '5px 8px',
                        borderRadius: 4,
                        fontSize: 13,
                        display: 'flex',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span>{translateCategory(cat.name)}</span>
                      <span style={{ color: '#9ca3af', fontSize: 12 }}>({cat.count})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {meta.brands.length > 0 && (
              <div>
                <div className="form-label" style={{ marginBottom: 8 }}>
                  {t.shop.brandsLabel}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <button
                    type="button"
                    onClick={() => updateFilter('brand', '')}
                    style={{
                      textAlign: 'left',
                      background: !brand ? '#eef9f0' : 'transparent',
                      color: !brand ? '#288937' : '#374151',
                      fontWeight: !brand ? 700 : 500,
                      border: 'none',
                      padding: '5px 8px',
                      borderRadius: 4,
                      fontSize: 13,
                    }}
                  >
                    {t.shop.allBrands}
                  </button>
                  {meta.brands.map((b) => (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => updateFilter('brand', b.name)}
                      style={{
                        textAlign: 'left',
                        background: brand === b.name ? '#eef9f0' : 'transparent',
                        color: brand === b.name ? '#288937' : '#374151',
                        fontWeight: brand === b.name ? 700 : 500,
                        border: 'none',
                        padding: '5px 8px',
                        borderRadius: 4,
                        fontSize: 13,
                      }}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>

          {/* Product Results */}
          <div>
            {loading ? (
              <div className="products-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div
                    key={n}
                    style={{
                      height: 350,
                      borderRadius: 4,
                      background: '#f3f4f6',
                      border: '1px solid #e5e7eb',
                    }}
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div
                style={{
                  padding: '54px 20px',
                  textAlign: 'center',
                  border: '1px solid #e5e7eb',
                  borderRadius: 6,
                }}
              >
                <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>
                  {t.shop.noMatch}
                </p>
                <button type="button" className="promo-shop-btn" onClick={clearFilters}>
                  {t.shop.resetFilters}
                </button>
              </div>
            ) : (
              <div className="products-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .shop-layout-grid {
            grid-template-columns: 1fr !important;
          }
          .shop-layout-grid .products-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 540px) {
          .shop-layout-grid .products-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}
