import React, { useState } from 'react';
import { X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const GOOGLE_REDIRECT_URI =
  import.meta.env.VITE_GOOGLE_REDIRECT_URI || `${window.location.origin}/dashboard`;
const isGoogleConfigured =
  Boolean(GOOGLE_CLIENT_ID) && !GOOGLE_CLIENT_ID.includes('your_google_client_id');

export default function AuthModal() {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    loginWithForm,
    signupWithForm,
  } = useAuth();
  const { t } = useLanguage();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetAndSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithForm(email, password);
      } else {
        await signupWithForm({ name, email, phone, password });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleRedirect = () => {
    if (!isGoogleConfigured) {
      setError(t.auth.googleError);
      return;
    }
    const params = new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      redirect_uri: GOOGLE_REDIRECT_URI,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
    });
    sessionStorage.setItem('aai_auth_return', window.location.pathname + window.location.search);
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          className="backdrop-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={closeAuthModal}
        >
          <motion.div
            className="auth-modal-card"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left Landscape Brand Aside */}
            <div className="auth-modal-aside">
              <div className="auth-aside-logo-wrap">
                <img
                  src="/logo.svg"
                  alt="Aai Nursery & Sheti Avajare Logo"
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              </div>
              <h3 className="auth-aside-title">{t.brandFull}</h3>
              <p className="auth-aside-sub">{authModalReason || t.auth.checkoutPrompt}</p>

              <ul className="auth-aside-perks">
                <li>
                  <CheckCircle2 size={15} />
                  <span>{t.trust.t1Title}</span>
                </li>
                <li>
                  <CheckCircle2 size={15} />
                  <span>{t.trust.t2Title}</span>
                </li>
                <li>
                  <CheckCircle2 size={15} />
                  <span>{t.trust.t3Title}</span>
                </li>
              </ul>
            </div>

            {/* Right Landscape Form Body */}
            <div className="auth-modal-body">
              <button
                type="button"
                onClick={closeAuthModal}
                className="auth-close-btn"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>

              <h2 className="auth-form-heading">
                {mode === 'login' ? t.auth.signInTitle : t.auth.signUpTitle}
              </h2>

              {/* Tabs */}
              <div className="auth-tabs-bar">
                <button
                  type="button"
                  onClick={() => resetAndSwitch('login')}
                  className={`auth-tab-btn ${mode === 'login' ? 'active' : ''}`}
                >
                  {t.auth.loginTab}
                </button>
                <button
                  type="button"
                  onClick={() => resetAndSwitch('signup')}
                  className={`auth-tab-btn ${mode === 'signup' ? 'active' : ''}`}
                >
                  {t.auth.signupTab}
                </button>
              </div>

              {error && (
                <div className="auth-error-box">
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {/* Google Sign-In */}
              <button type="button" onClick={handleGoogleRedirect} className="auth-google-btn">
                <svg width="18" height="18" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3.01h3.87c2.26-2.08 3.58-5.15 3.58-8.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.01c-1.08.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.99-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77z"
                  />
                </svg>
                <span>{t.auth.continueGoogle}</span>
              </button>

              <div className="auth-divider">
                <div className="auth-divider-line" />
                <span>{t.auth.orUseEmail}</span>
                <div className="auth-divider-line" />
              </div>

              {/* Form Login / Signup */}
              <form onSubmit={handleSubmit}>
                <div className={mode === 'signup' ? 'auth-signup-grid' : ''}>
                  {mode === 'signup' && (
                    <div className="form-group">
                      <label className="form-label">{t.auth.fullName}</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Ramesh Patil"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                    </div>
                  )}

                  {mode === 'signup' && (
                    <div className="form-group">
                      <label className="form-label">{t.auth.mobileNumber}</label>
                      <input
                        type="tel"
                        className="form-control"
                        placeholder="+91 98599 94998"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="form-group">
                    <label className="form-label">{t.auth.emailAddress}</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="farmer@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">{t.auth.password}</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder={t.auth.minChars}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary-full" disabled={submitting}>
                  {submitting
                    ? t.auth.pleaseWait
                    : mode === 'login'
                    ? t.auth.loginBtn
                    : t.auth.createBtn}
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
