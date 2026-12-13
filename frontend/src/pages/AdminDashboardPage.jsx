import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  IndianRupee,
  Plus,
  Edit3,
  Trash2,
  X,
  ShieldAlert,
  Search,
  LayoutList,
  LayoutGrid,
  Upload,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import api from '../services/api';
import { uploadProductImageFiles } from '../services/upload';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ORDER_STATUSES = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'COD_PENDING'];

const EMPTY_PRODUCT = {
  name: '',
  marathiName: '',
  category: 'Fruit Plants',
  productType: 'plant',
  brand: 'Aai Nursery',
  price: '',
  mrp: '',
  stock: 25,
  unit: 'Plant',
  badge: '',
  imageUrl: '/images/prod-mango.jpg',
  images: [],
  shortDescription: '',
  description: '',
  isNewArrival: false,
  isFeatured: true,
  isTopSeller: false,
  isActive: true,
};

export default function AdminDashboardPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { lang, t, translateCategory } = useLanguage();

  const [activeTab, setActiveTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    totalRevenue: 0,
    totalProducts: 0,
    lowStockCount: 0,
    totalCustomers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [productViewMode, setProductViewMode] = useState('list');
  const [statusMessage, setStatusMessage] = useState('');

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');

  const isAdmin = isAuthenticated && user?.role === 'admin';

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [ordersRes, productsRes] = await Promise.all([
        api.get('/orders/admin/all'),
        api.get('/products/admin/all'),
      ]);
      if (ordersRes.data.success) {
        setOrders(ordersRes.data.orders || []);
        setStats(ordersRes.data.stats || {});
      }
      if (productsRes.data.success) {
        setProducts(productsRes.data.products || []);
      }
    } catch (err) {
      setStatusMessage(err.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [isAdmin, authLoading]);

  const notify = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(''), 3000);
  };

  const handleOrderUpdate = async (orderId, field, value) => {
    try {
      const { data } = await api.put(`/orders/admin/${orderId}/status`, { [field]: value });
      if (data.success) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
        notify('Order updated successfully.');
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Could not update order.');
    }
  };

  const openAddProduct = () => {
    setEditingId(null);
    setFormState(EMPTY_PRODUCT);
    setUploadError('');
    setUploadNotice('');
    setProductModalOpen(true);
  };

  const openEditProduct = (product) => {
    const existingImages = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
    setEditingId(product._id);
    setUploadError('');
    setUploadNotice('');
    setFormState({
      name: product.name || '',
      marathiName: product.marathiName || '',
      category: product.category || 'Fruit Plants',
      productType: product.productType || 'plant',
      brand: product.brand || 'Aai Nursery',
      price: product.price ?? '',
      mrp: product.mrp ?? '',
      stock: product.stock ?? 0,
      unit: product.unit || 'Unit',
      badge: product.badge || '',
      imageUrl: existingImages[0] || '/images/prod-tiller.jpg',
      images: existingImages,
      shortDescription: product.shortDescription || '',
      description: product.description || '',
      isNewArrival: Boolean(product.isNewArrival),
      isFeatured: Boolean(product.isFeatured),
      isTopSeller: Boolean(product.isTopSeller),
      isActive: product.isActive !== false,
    });
    setProductModalOpen(true);
  };

  const handleDeviceImageUpload = async (e) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    setUploadError('');
    setUploadNotice('');
    setUploadingImage(true);
    try {
      const data = await uploadProductImageFiles(selectedFiles);
      const uploadedUrls = (data.files || []).map((f) => f.url).filter(Boolean);
      if (uploadedUrls.length > 0) {
        setFormState((prev) => {
          const base = (prev.images || []).filter(
            (img) => img && img !== '/images/prod-mango.jpg' && img !== '/images/prod-tiller.jpg'
          );
          const merged = Array.from(new Set([...uploadedUrls, ...base]));
          return {
            ...prev,
            imageUrl: merged[0],
            images: merged,
          };
        });
        setUploadNotice(t.admin.cloudinaryUploadSuccess);
      }
    } catch (err) {
      setUploadError(
        err.response?.data?.message || 'Cloudinary upload failed. Please check server config.'
      );
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleRemoveProductImage = (urlToRemove) => {
    setFormState((prev) => {
      const remaining = (prev.images || []).filter((url) => url !== urlToRemove);
      return {
        ...prev,
        images: remaining,
        imageUrl: remaining[0] || '',
      };
    });
  };

  const handleSetPrimaryImage = (primaryUrl) => {
    setFormState((prev) => {
      const reordered = [primaryUrl, ...(prev.images || []).filter((url) => url !== primaryUrl)];
      return {
        ...prev,
        images: reordered,
        imageUrl: primaryUrl,
      };
    });
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSavingProduct(true);
    try {
      const trimmedUrl = (formState.imageUrl || '').trim();
      const extraImages = (formState.images || []).filter((url) => url && url !== trimmedUrl);
      const finalImages = trimmedUrl
        ? [trimmedUrl, ...extraImages]
        : extraImages.length > 0
          ? extraImages
          : ['/images/prod-tiller.jpg'];

      const payload = {
        name: formState.name,
        marathiName: formState.marathiName,
        category: formState.category,
        productType: formState.productType,
        brand: formState.brand,
        price: Number(formState.price),
        mrp: formState.mrp ? Number(formState.mrp) : undefined,
        stock: Number(formState.stock),
        unit: formState.unit,
        badge: formState.badge,
        images: finalImages,
        shortDescription: formState.shortDescription || formState.name,
        description: formState.description || formState.shortDescription || formState.name,
        isNewArrival: formState.isNewArrival,
        isFeatured: formState.isFeatured,
        isTopSeller: formState.isTopSeller,
        isActive: formState.isActive,
      };

      if (editingId) {
        const { data } = await api.put(`/products/${editingId}`, payload);
        if (data.success) {
          setProducts((prev) => prev.map((p) => (p._id === editingId ? data.product : p)));
          notify('Product updated.');
        }
      } else {
        const { data } = await api.post('/products', payload);
        if (data.success) {
          setProducts((prev) => [data.product, ...prev]);
          notify('Product added to catalog.');
        }
      }
      setProductModalOpen(false);
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm(t.admin.deleteConfirm)) return;
    try {
      const { data } = await api.delete(`/products/${productId}`);
      if (data.success) {
        setProducts((prev) => prev.filter((p) => p._id !== productId));
        notify('Product deleted.');
      }
    } catch (err) {
      notify(err.response?.data?.message || 'Failed to delete product.');
    }
  };

  if (authLoading) {
    return (
      <div className="container" style={{ padding: '60px 20px', textAlign: 'center' }}>
        Loading...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <main style={{ padding: '70px 0' }}>
        <div className="container" style={{ maxWidth: 480, textAlign: 'center' }}>
          <div
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 36,
              background: '#ffffff',
            }}
          >
            <ShieldAlert size={42} color="#b91c1c" style={{ margin: '0 auto 12px' }} />
            <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
              {t.admin.accessDeniedTitle}
            </h1>
            <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 22 }}>
              {t.admin.accessDeniedDesc}
            </p>
            <Link to="/" className="promo-shop-btn" style={{ padding: '12px 24px', display: 'inline-block' }}>
              {t.admin.backHome}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const filteredProducts = products.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.marathiName?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q)
    );
  });

  return (
    <main style={{ padding: '28px 0 64px', background: '#f9fafb', minHeight: '75vh' }}>
      <div className="container">
        {/* Header */}
        <div className="section-header-bar" style={{ background: '#fff', padding: '16px 20px', borderRadius: 6, border: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <LayoutDashboard size={22} color="#288937" />
            <h1 className="section-heading-upper">{t.admin.title}</h1>
            <span className="admin-role-tag">{t.adminBadge}</span>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/admin/users"
              className="btn-buy-outline"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 14px', fontSize: 11.5 }}
            >
              <Users size={15} />
              <span>{t.admin.manageUsers}</span>
            </Link>
            <button type="button" className="promo-shop-btn" onClick={openAddProduct} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Plus size={15} />
              <span>{t.admin.addProduct}</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div
            style={{
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              padding: '10px 16px',
              borderRadius: 6,
              fontSize: 13.5,
              fontWeight: 600,
              marginBottom: 18,
            }}
          >
            {statusMessage}
          </div>
        )}

        {/* KPI Cards */}
        <div className="admin-stats-grid">
          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <IndianRupee size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.totalRevenue}</div>
              <div className="admin-stat-value">
                ₹{Number(stats.totalRevenue || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <ShoppingBag size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.totalOrders}</div>
              <div className="admin-stat-value">
                {stats.totalOrders || 0}{' '}
                <span style={{ fontSize: 12, color: '#288937', fontWeight: 600 }}>
                  ({stats.pendingOrders || 0} {t.admin.pendingCount})
                </span>
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Package size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.catalogProducts}</div>
              <div className="admin-stat-value">
                {products.length}{' '}
                <span style={{ fontSize: 12, color: '#b45309', fontWeight: 600 }}>
                  ({stats.lowStockCount || 0} {t.admin.lowStock})
                </span>
              </div>
            </div>
          </div>

          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.customers}</div>
              <div className="admin-stat-value">{stats.totalCustomers || 0}</div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="admin-tabs-row">
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <ShoppingBag size={16} />
            <span>
              {t.admin.ordersTab} ({orders.length})
            </span>
          </button>
          <button
            type="button"
            className={`admin-tab-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <Package size={16} />
            <span>
              {t.admin.productsTab} ({products.length})
            </span>
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Loading...</div>
        ) : activeTab === 'orders' ? (
          /* ORDERS TABLE */
          <div className="admin-panel-card">
            {orders.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>
                {t.admin.noOrders}
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>{t.admin.orderStatus}</th>
                      <th>{t.admin.paymentStatus}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td>
                          <strong>#{order.orderNumber}</strong>
                          <div style={{ fontSize: 11.5, color: '#6b7280' }}>
                            {new Date(order.createdAt).toLocaleDateString('en-IN')}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>
                            {order.shippingAddress?.fullName || order.user?.name}
                          </div>
                          <div style={{ fontSize: 12, color: '#6b7280' }}>
                            {order.shippingAddress?.phone} • {order.shippingAddress?.villageOrCity},{' '}
                            {order.shippingAddress?.district}
                          </div>
                        </td>
                        <td>
                          {order.items?.map((i, idx) => (
                            <div key={idx} style={{ fontSize: 12.5 }}>
                              {i.name} × {i.quantity}
                            </div>
                          ))}
                        </td>
                        <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                          ₹{Number(order.totalAmount).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <span style={{ fontSize: 12, fontWeight: 600 }}>
                            {order.paymentMethod === 'RAZORPAY' ? 'Online' : 'COD'}
                          </span>
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={order.orderStatus}
                            onChange={(e) =>
                              handleOrderUpdate(order._id, 'orderStatus', e.target.value)
                            }
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={order.paymentStatus}
                            onChange={(e) =>
                              handleOrderUpdate(order._id, 'paymentStatus', e.target.value)
                            }
                          >
                            {PAYMENT_STATUSES.map((ps) => (
                              <option key={ps} value={ps}>
                                {ps}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          /* PRODUCTS LIST / CARD VIEW */
          <div className="admin-panel-card">
            <div className="admin-products-toolbar">
              <div className="admin-search-box">
                <Search size={16} color="#6b7280" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder={t.admin.searchProducts}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ border: 'none', outline: 'none', width: '100%', fontSize: 14 }}
                />
              </div>

              <div className="admin-view-toggle" role="group" aria-label="Product view mode">
                <button
                  type="button"
                  className={`admin-view-btn ${productViewMode === 'list' ? 'active' : ''}`}
                  onClick={() => setProductViewMode('list')}
                >
                  <LayoutList size={15} />
                  <span>{t.admin.listView}</span>
                </button>
                <button
                  type="button"
                  className={`admin-view-btn ${productViewMode === 'card' ? 'active' : ''}`}
                  onClick={() => setProductViewMode('card')}
                >
                  <LayoutGrid size={15} />
                  <span>{t.admin.cardView}</span>
                </button>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <div style={{ padding: 36, textAlign: 'center', color: '#6b7280', fontSize: 14 }}>
                No matching products found.
              </div>
            ) : productViewMode === 'list' ? (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Brand</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <img
                              src={p.images?.[0] || '/images/prod-tiller.jpg'}
                              alt={p.name}
                              style={{
                                width: 44,
                                height: 44,
                                objectFit: 'contain',
                                border: '1px solid #e5e7eb',
                                borderRadius: 4,
                                padding: 2,
                                background: '#fff',
                                flexShrink: 0,
                              }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, fontSize: 13.5 }}>{p.name}</div>
                              {p.marathiName && (
                                <div style={{ fontSize: 12, color: '#6b7280' }}>{p.marathiName}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>{p.category}</td>
                        <td>{p.brand}</td>
                        <td style={{ fontWeight: 700 }}>
                          ₹{Number(p.price).toLocaleString('en-IN')}
                        </td>
                        <td>
                          <span
                            style={{
                              fontWeight: 700,
                              color: p.stock <= 10 ? '#b45309' : '#1f6e2b',
                            }}
                          >
                            {p.stock} {p.unit}
                          </span>
                        </td>
                        <td>
                          <span
                            style={{
                              padding: '3px 8px',
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 700,
                              background: p.isActive ? '#e7f5e9' : '#fee2e2',
                              color: p.isActive ? '#1f6e2b' : '#b91c1c',
                            }}
                          >
                            {p.isActive ? t.admin.activeStatus : t.admin.hiddenStatus}
                          </span>
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              style={{
                                border: '1px solid #d1d5db',
                                background: '#fff',
                                padding: '5px 8px',
                                borderRadius: 4,
                                color: '#374151',
                              }}
                              title="Edit"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p._id)}
                              style={{
                                border: '1px solid #fecaca',
                                background: '#fef2f2',
                                padding: '5px 8px',
                                borderRadius: 4,
                                color: '#dc2626',
                              }}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admin-cards-wrap">
                <div className="products-grid">
                  {filteredProducts.map((p) => {
                    const discountPercent =
                      p.mrp && p.mrp > p.price
                        ? Math.round(((p.mrp - p.price) / p.mrp) * 100)
                        : 0;
                    const primaryTitle =
                      (lang === 'mr' || lang === 'hi') && p.marathiName
                        ? p.marathiName
                        : p.name;
                    const secondaryTitle =
                      (lang === 'mr' || lang === 'hi') && p.marathiName
                        ? p.name
                        : p.marathiName;

                    return (
                      <div key={p._id} className="product-card">
                        <div className="product-card-img-wrap">
                          {p.badge && <span className="product-badge">{p.badge}</span>}
                          {discountPercent > 0 && (
                            <span className="product-discount-badge">
                              {discountPercent}% {t.product.off}
                            </span>
                          )}
                          <img
                            src={p.images?.[0] || '/images/prod-tiller.jpg'}
                            alt={primaryTitle}
                            className="product-card-img"
                            loading="lazy"
                          />
                        </div>

                        <div className="product-card-body">
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 6,
                              marginBottom: 4,
                            }}
                          >
                            <div className="product-card-meta" style={{ marginBottom: 0 }}>
                              {translateCategory(p.category)} • {p.brand}
                            </div>
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: 999,
                                fontSize: 10,
                                fontWeight: 700,
                                flexShrink: 0,
                                background: p.isActive ? '#e7f5e9' : '#fee2e2',
                                color: p.isActive ? '#1f6e2b' : '#b91c1c',
                              }}
                            >
                              {p.isActive ? t.admin.activeStatus : t.admin.hiddenStatus}
                            </span>
                          </div>

                          <div className="product-card-title">{primaryTitle}</div>
                          {secondaryTitle && (
                            <div className="product-card-marathi">{secondaryTitle}</div>
                          )}

                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 700,
                              color: p.stock <= 10 ? '#b45309' : '#1f6e2b',
                              marginBottom: 8,
                            }}
                          >
                            {t.admin.inStockLabel}: {p.stock} {p.unit}
                          </div>

                          <div className="product-price-row">
                            <span className="product-price-now">
                              ₹{Number(p.price).toLocaleString('en-IN')}
                            </span>
                            {p.mrp && p.mrp > p.price && (
                              <span className="product-price-mrp">
                                ₹{Number(p.mrp).toLocaleString('en-IN')}
                              </span>
                            )}
                            <span className="product-unit-tag">/ {p.unit || 'Unit'}</span>
                          </div>

                          <div className="product-card-actions">
                            <button
                              type="button"
                              className="btn-add-cart"
                              onClick={() => openEditProduct(p)}
                            >
                              <Edit3 size={14} />
                              <span>{t.checkout.editAddressBtn}</span>
                            </button>
                            <button
                              type="button"
                              className="btn-buy-outline"
                              style={{
                                borderColor: '#fecaca',
                                color: '#dc2626',
                                background: '#fef2f2',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}
                              onClick={() => handleDeleteProduct(p._id)}
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {productModalOpen && (
        <div className="backdrop-overlay" onClick={() => setProductModalOpen(false)}>
          <div
            className="auth-modal-card"
            style={{ display: 'block', maxWidth: 680, padding: 26, overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="auth-close-btn"
              onClick={() => setProductModalOpen(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>

            <h2 className="auth-form-heading">
              {editingId ? t.admin.editProduct : t.admin.addProduct}
            </h2>

            <form onSubmit={handleSaveProduct}>
              <div className="auth-signup-grid">
                <div className="form-group">
                  <label className="form-label">Product Name (English) *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Marathi / Hindi Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.marathiName}
                    onChange={(e) => setFormState({ ...formState, marathiName: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select
                    className="form-control"
                    value={formState.productType}
                    onChange={(e) => setFormState({ ...formState, productType: e.target.value })}
                  >
                    <option value="plant">Nursery Plant</option>
                    <option value="nursery_product">Nursery Supply</option>
                    <option value="equipment">Farm Equipment</option>
                    <option value="accessory">Accessory / Spare Part</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Brand</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.brand}
                    onChange={(e) => setFormState({ ...formState, brand: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Selling Price (₹) *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formState.price}
                    onChange={(e) => setFormState({ ...formState, price: e.target.value })}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">MRP (₹)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formState.mrp}
                    onChange={(e) => setFormState({ ...formState, mrp: e.target.value })}
                    min="0"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Stock *</label>
                  <input
                    type="number"
                    className="form-control"
                    value={formState.stock}
                    onChange={(e) => setFormState({ ...formState, stock: e.target.value })}
                    min="0"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Unit</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formState.unit}
                    onChange={(e) => setFormState({ ...formState, unit: e.target.value })}
                  />
                </div>
              </div>

              {/* Cloudinary Device Upload & Primary Image URL */}
              <div
                className="form-group"
                style={{
                  border: '1px dashed #86efac',
                  background: '#f8fcf9',
                  borderRadius: 6,
                  padding: 14,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <label className="form-label" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <ImageIcon size={15} color="#288937" />
                    <span>{t.admin.uploadImageLabel}</span>
                  </label>
                  <label
                    className="locate-me-btn"
                    style={{
                      cursor: uploadingImage ? 'wait' : 'pointer',
                      opacity: uploadingImage ? 0.7 : 1,
                    }}
                  >
                    {uploadingImage ? (
                      <Loader2 size={14} className="spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    <span>
                      {uploadingImage ? t.admin.uploadingCloudinary : t.admin.uploadFromDevice}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
                      multiple
                      disabled={uploadingImage}
                      onChange={handleDeviceImageUpload}
                      style={{ display: 'none' }}
                    />
                  </label>
                </div>

                {uploadError && (
                  <div
                    style={{
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      color: '#b91c1c',
                      padding: '8px 12px',
                      borderRadius: 4,
                      fontSize: 12,
                      marginBottom: 10,
                    }}
                  >
                    {uploadError}
                  </div>
                )}

                {uploadNotice && (
                  <div
                    style={{
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      color: '#065f46',
                      padding: '8px 12px',
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 600,
                      marginBottom: 10,
                    }}
                  >
                    {uploadNotice}
                  </div>
                )}

                {((formState.images && formState.images.length > 0) || formState.imageUrl) && (
                  <div
                    style={{
                      display: 'flex',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginBottom: 10,
                    }}
                  >
                    {(formState.images?.length > 0
                      ? formState.images
                      : [formState.imageUrl]
                    )
                      .filter(Boolean)
                      .map((imgUrl, idx) => (
                        <div
                          key={`${imgUrl}-${idx}`}
                          style={{
                            position: 'relative',
                            width: 72,
                            height: 72,
                            border: idx === 0 ? '2px solid #288937' : '1px solid #d1d5db',
                            borderRadius: 5,
                            background: '#ffffff',
                            padding: 4,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <img
                            src={imgUrl}
                            alt={`Preview ${idx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                          />
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleSetPrimaryImage(imgUrl)}
                              style={{
                                position: 'absolute',
                                bottom: 2,
                                left: 2,
                                fontSize: 9,
                                fontWeight: 700,
                                background: '#288937',
                                color: '#fff',
                                border: 'none',
                                borderRadius: 3,
                                padding: '1px 4px',
                              }}
                              title="Set as primary image"
                            >
                              Main
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveProductImage(imgUrl)}
                            style={{
                              position: 'absolute',
                              top: -6,
                              right: -6,
                              width: 18,
                              height: 18,
                              borderRadius: '50%',
                              background: '#dc2626',
                              color: '#fff',
                              border: 'none',
                              fontSize: 11,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            title="Remove image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <label className="form-label" style={{ fontSize: 11.5, color: '#6b7280' }}>
                  Primary Image URL (auto-filled after Cloudinary upload)
                </label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.imageUrl}
                  onChange={(e) => setFormState({ ...formState, imageUrl: e.target.value })}
                  placeholder="https://res.cloudinary.com/..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Short Description *</label>
                <input
                  type="text"
                  className="form-control"
                  value={formState.shortDescription}
                  onChange={(e) =>
                    setFormState({ ...formState, shortDescription: e.target.value })
                  }
                  required
                />
              </div>

              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 16, fontSize: 13 }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={formState.isFeatured}
                    onChange={(e) => setFormState({ ...formState, isFeatured: e.target.checked })}
                  />
                  Featured
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={formState.isNewArrival}
                    onChange={(e) =>
                      setFormState({ ...formState, isNewArrival: e.target.checked })
                    }
                  />
                  New Arrival
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={formState.isTopSeller}
                    onChange={(e) =>
                      setFormState({ ...formState, isTopSeller: e.target.checked })
                    }
                  />
                  Top Seller
                </label>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState({ ...formState, isActive: e.target.checked })}
                  />
                  Active in Store
                </label>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn-primary-full" disabled={savingProduct}>
                  {savingProduct ? '...' : t.admin.saveProduct}
                </button>
                <button
                  type="button"
                  className="btn-buy-outline"
                  onClick={() => setProductModalOpen(false)}
                >
                  {t.admin.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
