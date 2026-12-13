import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const GOOGLE_REDIRECT_URI =
  import.meta.env.VITE_GOOGLE_REDIRECT_URI || `${window.location.origin}/dashboard`;

export default function GoogleCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginWithGoogle } = useAuth();
  const [error, setError] = useState('');
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    const code = searchParams.get('code');
    const authError = searchParams.get('error');

    if (authError) {
      setError('Google sign-in was cancelled or denied.');
      return;
    }

    if (!code) {
      navigate('/', { replace: true });
      return;
    }

    loginWithGoogle({ code, redirectUri: GOOGLE_REDIRECT_URI })
      .then(() => {
        const returnTo = sessionStorage.getItem('aai_auth_return') || '/';
        sessionStorage.removeItem('aai_auth_return');
        navigate(returnTo, { replace: true });
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Could not complete Google sign-in.');
      });
  }, [searchParams, loginWithGoogle, navigate]);

  return (
    <main style={{ padding: '72px 0' }}>
      <div className="container" style={{ maxWidth: 460, textAlign: 'center' }}>
        <div
          style={{
            border: '1px solid #e5e7eb',
            borderRadius: 8,
            padding: 32,
            background: '#ffffff',
          }}
        >
          {error ? (
            <>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#b91c1c', marginBottom: 10 }}>
                Sign-In Failed
              </h2>
              <p style={{ fontSize: 14, color: '#4b5563', marginBottom: 20 }}>{error}</p>
              <button
                type="button"
                className="promo-shop-btn"
                onClick={() => navigate('/', { replace: true })}
              >
                Return to Home
              </button>
            </>
          ) : (
            <>
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#111827', marginBottom: 8 }}>
                Signing you in...
              </h2>
              <p style={{ fontSize: 14, color: '#6b7280' }}>
                Please wait a moment while we complete your Google sign-in.
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
