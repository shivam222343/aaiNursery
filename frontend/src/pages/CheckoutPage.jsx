import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  CreditCard,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  Lock,
  MapPin,
  Plus,
  Edit3,
  Trash2,
  LocateFixed,
  Loader2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';

const EMPTY_ADDRESS = {
  label: 'Farm / Home',
  fullName: '',
  phone: '',
  street: '',
  villageOrCity: '',
  taluka: '',
  district: '',
  state: 'Maharashtra',
  pincode: '',
};

/**
 * Reverse-geocode GPS coordinates to Indian delivery address fields.
 * Uses OpenStreetMap Nominatim with BigDataCloud fallback.
 */
async function reverseGeocodeCoords(lat, lon) {
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        lat
      )}&lon=${encodeURIComponent(lon)}&addressdetails=1&accept-language=en`,
      { headers: { Accept: 'application/json' } }
    );
    if (resp.ok) {
      const data = await resp.json();
      const addr = data?.address || {};
      const streetParts = [
        addr.house_number,
        addr.road,
        addr.neighbourhood || addr.suburb || addr.hamlet || addr.residential,
      ].filter(Boolean);
      const streetFallback = data?.display_name
        ? data.display_name.split(',').slice(0, 2).join(', ').trim()
        : '';

      const districtRaw = addr.state_district || addr.county || addr.city || '';
      const cleanDistrict = districtRaw.replace(/\s+District$/i, '').trim();
      const talukaRaw =
        addr.subdistrict ||
        (addr.county && addr.county !== addr.state_district ? addr.county : '');

      const parsed = {
        street: streetParts.join(', ') || streetFallback,
        villageOrCity: addr.village || addr.town || addr.city || addr.suburb || '',
        taluka: talukaRaw ? talukaRaw.replace(/\s+Taluka$/i, '').trim() : '',
        district: cleanDistrict,
        state: addr.state || '',
        pincode: addr.postcode || '',
      };

      if (parsed.street || parsed.pincode || parsed.villageOrCity) {
        return parsed;
      }
    }
  } catch {
    // Fall through to secondary reverse geocoder
  }

  const fallbackResp = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      lat
    )}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`
  );
  if (!fallbackResp.ok) {
    throw new Error('Reverse geocode failed');
  }
  const bdc = await fallbackResp.json();
  const adminAreas = bdc?.localityInfo?.administrative || [];
  const districtArea = adminAreas.find((a) => /district/i.test(a.name || ''))?.name || '';

  return {
    street: bdc.locality || bdc.city || '',
    villageOrCity: bdc.city || bdc.locality || '',
    taluka: '',
    district: (districtArea || bdc.city || '').replace(/\s+District$/i, '').trim(),
    state: bdc.principalSubdivision || 'Maharashtra',
    pincode: bdc.postcode || '',
  };
}

export default function CheckoutPage() {
  const location = useLocation();
  const {
    user,
    isAuthenticated,
    openAuthModal,
    refreshUser,
    saveAddress,
    selectDefaultAddress,
    deleteAddress,
  } = useAuth();
  const { items: cartItems, clearCartState } = useCart();
  const { t } = useLanguage();

  const buyNowItem = location.state?.buyNowItem || null;
  const checkoutItems = buyNowItem ? [buyNowItem] : cartItems;

  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [razorpayEnabled, setRazorpayEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingAddr, setSavingAddr] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [showAddressSelector, setShowAddressSelector] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [selectedAddressId, setSelectedAddressId] = useState(null);

  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [notes, setNotes] = useState('');
  const [showLocateConsent, setShowLocateConsent] = useState(false);
  const [locating, setLocating] = useState(false);

  // Build normalized saved address list (supports both multi-address array and legacy savedAddress)
  const savedAddressesList = useMemo(() => {
    if (!user) return [];
    if (Array.isArray(user.savedAddresses) && user.savedAddresses.length > 0) {
      return user.savedAddresses;
    }
    if (user.savedAddress && user.savedAddress.street) {
      return [{ ...user.savedAddress, _id: 'legacy-default', isDefault: true }];
    }
    return [];
  }, [user]);

  // Populate initial default address & last payment preference
  useEffect(() => {
    if (!user) return;

    if (savedAddressesList.length > 0) {
      const def = savedAddressesList.find((a) => a.isDefault) || savedAddressesList[0];
      setSelectedAddressId(def._id);
      setAddress({
        label: def.label || 'Farm / Home',
        fullName: def.fullName || user.name || '',
        phone: def.phone || user.phone || '',
        street: def.street || '',
        villageOrCity: def.villageOrCity || '',
        taluka: def.taluka || '',
        district: def.district || '',
        state: def.state || 'Maharashtra',
        pincode: def.pincode || '',
      });
      setShowAddressForm(false);
    } else {
      setAddress((prev) => ({
        ...prev,
        fullName: user.name || prev.fullName,
        phone: user.phone || prev.phone,
      }));
      setShowAddressForm(true);
    }
  }, [user, savedAddressesList]);

  useEffect(() => {
    api
      .get('/payments/config')
      .then(({ data }) => {
        if (data.success) {
          const enabled = Boolean(data.razorpayEnabled);
          setRazorpayEnabled(enabled);
          if (!enabled) {
            setPaymentMethod('COD');
          } else if (user?.lastPaymentMethod && ['RAZORPAY', 'COD'].includes(user.lastPaymentMethod)) {
            setPaymentMethod(user.lastPaymentMethod);
          }
        }
      })
      .catch(() => {});
  }, [user?.lastPaymentMethod]);

  const handleSelectSaved = async (saved) => {
    setSelectedAddressId(saved._id);
    setAddress({
      label: saved.label || 'Farm / Home',
      fullName: saved.fullName || '',
      phone: saved.phone || '',
      street: saved.street || '',
      villageOrCity: saved.villageOrCity || '',
      taluka: saved.taluka || '',
      district: saved.district || '',
      state: saved.state || 'Maharashtra',
      pincode: saved.pincode || '',
    });
    setShowAddressForm(false);
    setEditingAddressId(null);

    if (saved._id && saved._id !== 'legacy-default') {
      try {
        await selectDefaultAddress(saved._id);
      } catch {
        // Non-blocking; address is still active for current checkout
      }
    }
  };

  const handleStartAddNew = () => {
    setEditingAddressId(null);
    setAddress({
      ...EMPTY_ADDRESS,
      fullName: user?.name || '',
      phone: user?.phone || '',
    });
    setShowAddressSelector(true);
    setShowAddressForm(true);
  };

  const handleStartEditSaved = (saved, e) => {
    e.stopPropagation();
    setEditingAddressId(saved._id === 'legacy-default' ? null : saved._id);
    setAddress({
      label: saved.label || 'Farm / Home',
      fullName: saved.fullName || '',
      phone: saved.phone || '',
      street: saved.street || '',
      villageOrCity: saved.villageOrCity || '',
      taluka: saved.taluka || '',
      district: saved.district || '',
      state: saved.state || 'Maharashtra',
      pincode: saved.pincode || '',
    });
    setShowAddressSelector(true);
    setShowAddressForm(true);
  };

  const handleDeleteSaved = async (addressId, e) => {
    e.stopPropagation();
    if (!addressId || addressId === 'legacy-default') return;
    try {
      await deleteAddress(addressId);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete saved address.');
    }
  };

  const handleSaveAddressClick = async () => {
    setError('');
    if (
      !address.fullName ||
      !address.phone ||
      !address.street ||
      !address.villageOrCity ||
      !address.district ||
      !address.pincode
    ) {
      setError('Please fill in all required address fields before saving.');
      return;
    }

    setSavingAddr(true);
    try {
      const res = await saveAddress({
        ...(editingAddressId ? { addressId: editingAddressId } : {}),
        ...address,
        setAsDefault: true,
        lastPaymentMethod: paymentMethod,
      });
      if (res.success) {
        setShowAddressForm(false);
        setShowAddressSelector(false);
        setEditingAddressId(null);
        setInfoMsg(t.checkout.detailsSavedMsg);
        setTimeout(() => setInfoMsg(''), 3200);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save checkout details.');
    } finally {
      setSavingAddr(false);
    }
  };

  const handleRequestLocateMe = () => {
    setError('');
    if (!navigator.geolocation) {
      setError(t.checkout.locateErrorUnsupported);
      return;
    }
    setShowLocateConsent(true);
  };

  const handleConfirmLocateMe = () => {
    setShowLocateConsent(false);
    setError('');
    if (!navigator.geolocation) {
      setError(t.checkout.locateErrorUnsupported);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const located = await reverseGeocodeCoords(latitude, longitude);

          setAddress((prev) => ({
            ...prev,
            fullName: prev.fullName || user?.name || '',
            phone: prev.phone || user?.phone || '',
            street: located.street || prev.street,
            villageOrCity: located.villageOrCity || prev.villageOrCity,
            taluka: located.taluka || prev.taluka,
            district: located.district || prev.district,
            state: located.state || prev.state || 'Maharashtra',
            pincode: located.pincode || prev.pincode,
          }));
          setShowAddressForm(true);
          setInfoMsg(t.checkout.locateSuccess);
          setTimeout(() => setInfoMsg(''), 4500);
        } catch {
          setShowAddressForm(true);
          setError(t.checkout.locateErrorFailed);
        } finally {
          setLocating(false);
        }
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr?.code === 1) {
          setError(t.checkout.locateErrorDenied);
        } else {
          setError(t.checkout.locateErrorFailed);
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + (item.product?.price || 0) * item.quantity,
    0
  );
  const shippingCharge = subtotal > 0 && subtotal < 1999 ? 120 : 0;
  const totalAmount = subtotal + shippingCharge;

  const directPayloadItems = buyNowItem
    ? [{ productId: buyNowItem.product._id, quantity: buyNowItem.quantity }]
    : undefined;

  if (confirmedOrder) {
    return (
      <main style={{ padding: '56px 0' }}>
        <div className="container" style={{ maxWidth: 660 }}>
          <div
            style={{
              border: '1px solid #bfe0c4',
              borderRadius: 8,
              padding: 36,
              textAlign: 'center',
              background: '#f8fcf8',
            }}
          >
            <CheckCircle2 size={54} color="#288937" style={{ margin: '0 auto 14px' }} />
            <h1 style={{ fontSize: 24, fontWeight: 800, color: '#111827', marginBottom: 8 }}>
              {t.checkout.confirmedTitle}
            </h1>
            <p style={{ fontSize: 14.5, color: '#4b5563', marginBottom: 18 }}>
              {t.checkout.confirmedThanks}{' '}
              <strong>{confirmedOrder.orderNumber}</strong>.
            </p>
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #e5e7eb',
                borderRadius: 6,
                padding: 16,
                textAlign: 'left',
                marginBottom: 24,
                fontSize: 13.5,
              }}
            >
              <div>
                <strong>{t.checkout.paymentMethodLabel}:</strong>{' '}
                {confirmedOrder.paymentMethod === 'RAZORPAY'
                  ? t.checkout.onlinePaymentText
                  : t.checkout.codTitle}{' '}
                ({confirmedOrder.paymentStatus === 'PAID'
                  ? t.checkout.paidText
                  : t.checkout.payOnDeliveryText})
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>{t.checkout.totalAmountLabel}:</strong> ₹
                {Number(confirmedOrder.totalAmount).toLocaleString('en-IN')}
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>{t.checkout.deliveringToLabel}:</strong> {confirmedOrder.shippingAddress.fullName},{' '}
                {confirmedOrder.shippingAddress.villageOrCity},{' '}
                {confirmedOrder.shippingAddress.district} -{' '}
                {confirmedOrder.shippingAddress.pincode}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Link to="/orders" className="promo-shop-btn" style={{ padding: '12px 24px' }}>
                {t.checkout.viewMyOrders}
              </Link>
              <Link to="/shop" className="btn-buy-outline" style={{ padding: '10px 22px' }}>
                {t.checkout.continueShopping}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main style={{ padding: '70px 0' }}>
        <div className="container" style={{ maxWidth: 520, textAlign: 'center' }}>
          <div
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: 36,
              background: '#ffffff',
            }}
          >
            <Lock size={40} color="#288937" style={{ margin: '0 auto 12px' }} />
            <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>
              {t.checkout.loginRequiredTitle}
            </h1>
            <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 22 }}>
              {t.checkout.loginRequiredDesc}
            </p>
            <button
              type="button"
              className="btn-primary-full"
              onClick={() => openAuthModal(t.auth.checkoutPrompt)}
            >
              {t.checkout.signInCreateBtn}
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <main style={{ padding: '70px 0' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ marginBottom: 12 }}>{t.checkout.noItems}</h2>
          <Link to="/shop" className="promo-shop-btn" style={{ padding: '12px 24px' }}>
            {t.checkout.browseBtn}
          </Link>
        </div>
      </main>
    );
  }

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (
      !address.fullName ||
      !address.phone ||
      !address.street ||
      !address.villageOrCity ||
      !address.district ||
      !address.pincode
    ) {
      setShowAddressForm(true);
      setError('Please complete your delivery address.');
      return;
    }

    setSubmitting(true);

    try {
      if (paymentMethod === 'COD') {
        const { data } = await api.post('/orders/cod', {
          shippingAddress: address,
          items: directPayloadItems,
          notes,
        });
        if (data.success) {
          if (!buyNowItem) clearCartState();
          await refreshUser();
          setConfirmedOrder(data.order);
        }
        return;
      }

      const { data: rzpData } = await api.post('/payments/razorpay/create-order', {
        shippingAddress: address,
        items: directPayloadItems,
        notes,
      });

      if (!window.Razorpay) {
        setError('Online payment window failed to load. Please refresh or choose Cash on Delivery.');
        setSubmitting(false);
        return;
      }

      const options = {
        key: rzpData.keyId,
        amount: rzpData.amount,
        currency: rzpData.currency,
        name: 'Aai Nursery',
        description: 'Plants, Nursery Supplies & Agro Machinery',
        image: `${window.location.origin}/logo.svg`,
        order_id: rzpData.razorpayOrderId,
        prefill: {
          name: address.fullName,
          email: user.email,
          contact: address.phone,
        },
        theme: {
          color: '#288937',
        },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/razorpay/verify', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              shippingAddress: address,
              items: directPayloadItems,
              notes,
            });
            if (verifyRes.data.success) {
              if (!buyNowItem) clearCartState();
              await refreshUser();
              setConfirmedOrder(verifyRes.data.order);
            }
          } catch (verifyErr) {
            setError(
              verifyErr.response?.data?.message ||
                'Payment verification failed. Contact support if amount was debited.'
            );
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => setSubmitting(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setError(resp.error?.description || 'Payment failed. Please try again.');
        setSubmitting(false);
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not initiate order. Please check your details.');
      setSubmitting(false);
    }
  };

  const activeSaved = savedAddressesList.find((a) => a._id === selectedAddressId) || savedAddressesList[0];

  return (
    <main style={{ padding: '28px 0 60px' }}>
      <div className="container">
        <div className="section-header-bar">
          <h1 className="section-heading-upper">{t.checkout.secureCheckout}</h1>
        </div>

        {error && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '12px 16px',
              borderRadius: 4,
              marginBottom: 18,
              fontSize: 13.5,
            }}
          >
            {error}
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              color: '#065f46',
              padding: '12px 16px',
              borderRadius: 4,
              marginBottom: 18,
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            {infoMsg}
          </div>
        )}

        <form
          onSubmit={handlePlaceOrder}
          style={{
            display: 'grid',
            gridTemplateColumns: '1.4fr 1fr',
            gap: 28,
            alignItems: 'start',
          }}
          className="checkout-grid"
        >
          {/* Left: Shipping Address & Payment Method */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 6,
                padding: 22,
                background: '#ffffff',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: 10,
                  marginBottom: 16,
                }}
              >
                <h2 style={{ fontSize: 16, fontWeight: 800 }}>
                  {t.checkout.step1Title}
                </h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="locate-me-btn"
                    onClick={handleRequestLocateMe}
                    disabled={locating}
                  >
                    {locating ? (
                      <Loader2 size={14} className="spin" />
                    ) : (
                      <LocateFixed size={14} />
                    )}
                    <span>{locating ? t.checkout.locatingBtn : t.checkout.locateMeBtn}</span>
                  </button>
                  {savedAddressesList.length > 0 && (
                    <>
                      <button
                        type="button"
                        className="btn-buy-outline"
                        style={{ padding: '6px 12px', fontSize: 11.5 }}
                        onClick={() => {
                          setShowAddressSelector((prev) => !prev);
                          if (showAddressSelector) setShowAddressForm(false);
                        }}
                      >
                        {showAddressSelector ? t.checkout.hideDetails : t.checkout.changeDetails}
                      </button>
                      <button
                        type="button"
                        className="promo-shop-btn"
                        style={{
                          padding: '6px 12px',
                          fontSize: 11.5,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                        onClick={handleStartAddNew}
                      >
                        <Plus size={13} />
                        <span>{t.checkout.addNewAddress}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Explicit Location Permission Consent Box */}
              {showLocateConsent && (
                <div
                  style={{
                    border: '1px solid #86efac',
                    background: '#f0fdf4',
                    borderRadius: 6,
                    padding: '14px 16px',
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      fontWeight: 800,
                      fontSize: 13.5,
                      color: '#14532d',
                      marginBottom: 6,
                    }}
                  >
                    <LocateFixed size={16} color="#166534" />
                    <span>{t.checkout.locateConsentTitle}</span>
                  </div>
                  <p style={{ fontSize: 12.5, color: '#374151', lineHeight: 1.5, marginBottom: 12 }}>
                    {t.checkout.locateConsentDesc}
                  </p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="promo-shop-btn"
                      style={{ padding: '7px 14px', fontSize: 12 }}
                      onClick={handleConfirmLocateMe}
                    >
                      {t.checkout.locateAllowBtn}
                    </button>
                    <button
                      type="button"
                      className="btn-buy-outline"
                      style={{ padding: '7px 14px', fontSize: 12 }}
                      onClick={() => setShowLocateConsent(false)}
                    >
                      {t.checkout.cancelBtn}
                    </button>
                  </div>
                </div>
              )}

              {/* Active / Default Address Summary Card (when user has saved addresses and is not editing) */}
              {savedAddressesList.length > 0 && !showAddressSelector && !showAddressForm && activeSaved && (
                <div
                  style={{
                    border: '2px solid #288937',
                    background: '#f5fbf6',
                    borderRadius: 6,
                    padding: '14px 16px',
                    marginBottom: 14,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 6,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <MapPin size={16} color="#288937" />
                      <span style={{ fontWeight: 800, fontSize: 14, color: '#111827' }}>
                        {activeSaved.fullName}
                      </span>
                      <span
                        style={{
                          background: '#ffffff',
                          border: '1px solid #bfe0c4',
                          color: '#1f6e2b',
                          fontSize: 10.5,
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: 999,
                        }}
                      >
                        {activeSaved.label || 'Farm / Home'}
                      </span>
                    </div>
                    <span
                      style={{
                        background: '#288937',
                        color: '#ffffff',
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 9px',
                        borderRadius: 999,
                      }}
                    >
                      {t.checkout.defaultSelectedBadge}
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, color: '#374151', lineHeight: 1.5 }}>
                    {activeSaved.street}, {activeSaved.villageOrCity}
                    {activeSaved.taluka ? `, Tal. ${activeSaved.taluka}` : ''},{' '}
                    {activeSaved.district}, {activeSaved.state} - {activeSaved.pincode}
                  </div>
                  <div style={{ fontSize: 13, color: '#1f2937', fontWeight: 600, marginTop: 4 }}>
                    📞 {activeSaved.phone}
                  </div>
                </div>
              )}

              {/* Saved Addresses Selector List */}
              {savedAddressesList.length > 0 && showAddressSelector && (
                <div style={{ marginBottom: 18 }}>
                  <div className="form-label" style={{ marginBottom: 8 }}>
                    {t.checkout.savedAddressesTitle}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {savedAddressesList.map((saved) => {
                      const isSelected = saved._id === selectedAddressId && !showAddressForm;
                      return (
                        <div
                          key={saved._id}
                          onClick={() => handleSelectSaved(saved)}
                          style={{
                            border: isSelected ? '2px solid #288937' : '1px solid #d1d5db',
                            background: isSelected ? '#f5fbf6' : '#ffffff',
                            borderRadius: 6,
                            padding: '12px 14px',
                            cursor: 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'flex-start',
                            gap: 12,
                          }}
                        >
                          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                            <input
                              type="radio"
                              name="savedAddressChoice"
                              checked={saved._id === selectedAddressId}
                              onChange={() => handleSelectSaved(saved)}
                              style={{ marginTop: 4 }}
                            />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <strong style={{ fontSize: 14 }}>{saved.fullName}</strong>
                                <span
                                  style={{
                                    background: '#f3f4f6',
                                    color: '#374151',
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: 999,
                                  }}
                                >
                                  {saved.label || 'Farm / Home'}
                                </span>
                                {saved.isDefault && (
                                  <span
                                    style={{
                                      background: '#dcfce7',
                                      color: '#166534',
                                      fontSize: 10.5,
                                      fontWeight: 700,
                                      padding: '2px 8px',
                                      borderRadius: 999,
                                    }}
                                  >
                                    {t.checkout.defaultSelectedBadge}
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 13, color: '#4b5563', marginTop: 4 }}>
                                {saved.street}, {saved.villageOrCity}
                                {saved.taluka ? `, Tal. ${saved.taluka}` : ''}, {saved.district},{' '}
                                {saved.state} - {saved.pincode}
                              </div>
                              <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827', marginTop: 3 }}>
                                {saved.phone}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={(e) => handleStartEditSaved(saved, e)}
                              style={{
                                border: '1px solid #d1d5db',
                                background: '#ffffff',
                                borderRadius: 4,
                                padding: '5px 8px',
                                fontSize: 11.5,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                color: '#374151',
                              }}
                              title={t.checkout.editAddressBtn}
                            >
                              <Edit3 size={13} />
                            </button>
                            {saved._id !== 'legacy-default' && (
                              <button
                                type="button"
                                onClick={(e) => handleDeleteSaved(saved._id, e)}
                                style={{
                                  border: '1px solid #fecaca',
                                  background: '#fef2f2',
                                  borderRadius: 4,
                                  padding: '5px 8px',
                                  fontSize: 11.5,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  color: '#dc2626',
                                }}
                                title={t.checkout.deleteAddressBtn}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Address Form (when adding new, editing, or first-time customer) */}
              {showAddressForm && (
                <div
                  style={{
                    borderTop: savedAddressesList.length > 0 ? '1px solid #e5e7eb' : 'none',
                    paddingTop: savedAddressesList.length > 0 ? 16 : 0,
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">{t.checkout.addressLabel}</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Farm / Home / Nursery Office"
                      value={address.label}
                      onChange={(e) => setAddress({ ...address, label: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.fullName}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.fullName}
                        onChange={(e) => setAddress({ ...address, fullName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.mobileNumber}</label>
                      <input
                        type="tel"
                        className="form-control"
                        value={address.phone}
                        onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">{t.checkout.streetLabel}</label>
                    <input
                      type="text"
                      className="form-control"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.villageCity}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.villageOrCity}
                        onChange={(e) => setAddress({ ...address, villageOrCity: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.taluka}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.taluka}
                        onChange={(e) => setAddress({ ...address, taluka: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.district}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.district}
                        onChange={(e) => setAddress({ ...address, district: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.state}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">{t.checkout.pincode}</label>
                      <input
                        type="text"
                        className="form-control"
                        value={address.pincode}
                        onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="promo-shop-btn"
                      onClick={handleSaveAddressClick}
                      disabled={savingAddr}
                    >
                      {savingAddr ? t.checkout.savingDetails : t.checkout.saveDetailsBtn}
                    </button>
                    {savedAddressesList.length > 0 && (
                      <button
                        type="button"
                        className="btn-buy-outline"
                        onClick={() => {
                          setShowAddressForm(false);
                          setEditingAddressId(null);
                          if (activeSaved) handleSelectSaved(activeSaved);
                        }}
                      >
                        {t.checkout.cancelBtn}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">{t.checkout.notesLabel}</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={t.checkout.notesPlaceholder}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>

            {/* Payment Options */}
            <div
              style={{
                border: '1px solid #e5e7eb',
                borderRadius: 6,
                padding: 22,
                background: '#ffffff',
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
                {t.checkout.step2Title}
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <label
                  style={{
                    border:
                      paymentMethod === 'RAZORPAY'
                        ? '2px solid #288937'
                        : '1px solid #d1d5db',
                    borderRadius: 6,
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                    background: paymentMethod === 'RAZORPAY' ? '#f5fbf6' : '#fff',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'RAZORPAY'}
                    onChange={() => setPaymentMethod('RAZORPAY')}
                  />
                  <CreditCard size={20} color="#288937" />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>
                      {t.checkout.payOnlineTitle}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {razorpayEnabled
                        ? t.checkout.payOnlineDesc
                        : t.checkout.payOnlineUnavailable}
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    border:
                      paymentMethod === 'COD' ? '2px solid #288937' : '1px solid #d1d5db',
                    borderRadius: 6,
                    padding: 14,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    cursor: 'pointer',
                    background: paymentMethod === 'COD' ? '#f5fbf6' : '#fff',
                  }}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                  />
                  <Banknote size={20} color="#288937" />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.checkout.codTitle}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>{t.checkout.codDesc}</div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <aside
            style={{
              border: '1px solid #e5e7eb',
              borderRadius: 6,
              padding: 22,
              background: '#ffffff',
            }}
          >
            <h2 style={{ fontSize: 16, fontWeight: 800, marginBottom: 16 }}>
              {t.checkout.orderSummary}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              {checkoutItems.map((item) => (
                <div
                  key={item.product._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10,
                    fontSize: 13.5,
                    paddingBottom: 10,
                    borderBottom: '1px solid #f3f4f6',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: '#111827' }}>{item.product.name}</div>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>
                      {t.checkout.qty}: {item.quantity}
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 8 }}>
              <span style={{ color: '#6b7280' }}>{t.checkout.subtotal}</span>
              <span style={{ fontWeight: 600 }}>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginBottom: 14 }}>
              <span style={{ color: '#6b7280' }}>{t.checkout.deliveryCharge}</span>
              <span style={{ fontWeight: 600, color: shippingCharge === 0 ? '#288937' : '#111827' }}>
                {shippingCharge === 0 ? t.checkout.free : `₹${shippingCharge}`}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 18,
                fontWeight: 800,
                paddingTop: 12,
                borderTop: '1px solid #e5e7eb',
                marginBottom: 18,
              }}
            >
              <span>{t.checkout.totalPayable}</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>

            <button type="submit" className="btn-primary-full" disabled={submitting}>
              <ShieldCheck size={17} />
              <span>
                {submitting
                  ? t.checkout.processing
                  : paymentMethod === 'RAZORPAY'
                  ? `${t.checkout.payOnlineBtn} (₹${totalAmount.toLocaleString('en-IN')})`
                  : `${t.checkout.placeCodBtn} (₹${totalAmount.toLocaleString('en-IN')})`}
              </span>
            </button>
          </aside>
        </form>
      </div>

      <style>{`
        @media (max-width: 860px) {
          .checkout-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </main>
  );
}
