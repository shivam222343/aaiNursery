import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState('');
  const [pendingAction, setPendingAction] = useState(null);

  const fetchCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('aai_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      if (data.success) {
        setUser(data.user);
      }
    } catch {
      localStorage.removeItem('aai_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const openAuthModal = useCallback((reason = '', onSuccessCallback = null) => {
    setAuthModalReason(reason);
    setPendingAction(() => onSuccessCallback);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason('');
    setPendingAction(null);
  }, []);

  const handleAuthSuccess = useCallback(
    async (data) => {
      if (data.token) {
        localStorage.setItem('aai_token', data.token);
      }
      setUser(data.user);
      setAuthModalOpen(false);
      setAuthModalReason('');

      const callback = pendingAction;
      setPendingAction(null);
      if (typeof callback === 'function') {
        callback(data.user);
      }
    },
    [pendingAction]
  );

  const loginWithForm = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    await handleAuthSuccess(data);
    return data;
  };

  const signupWithForm = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    await handleAuthSuccess(data);
    return data;
  };

  const loginWithGoogle = async ({ credential, code, redirectUri }) => {
    const { data } = await api.post('/auth/google', { credential, code, redirectUri });
    await handleAuthSuccess(data);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network errors during logout
    }
    localStorage.removeItem('aai_token');
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/profile', payload);
    if (data.success) {
      setUser(data.user);
    }
    return data;
  };

  const saveAddress = async (payload) => {
    const { data } = await api.post('/auth/addresses', payload);
    if (data.success) {
      setUser(data.user);
    }
    return data;
  };

  const selectDefaultAddress = async (addressId) => {
    const { data } = await api.put(`/auth/addresses/${addressId}/select`);
    if (data.success) {
      setUser(data.user);
    }
    return data;
  };

  const deleteAddress = async (addressId) => {
    const { data } = await api.delete(`/auth/addresses/${addressId}`);
    if (data.success) {
      setUser(data.user);
    }
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        loading,
        authModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        loginWithForm,
        signupWithForm,
        loginWithGoogle,
        logout,
        updateProfile,
        refreshUser: fetchCurrentUser,
        saveAddress,
        selectDefaultAddress,
        deleteAddress,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
