import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ArrowLeft, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function AdminUsersPage() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const { t } = useLanguage();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isAdmin = isAuthenticated && user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) {
      if (!authLoading) setLoading(false);
      return;
    }

    setLoading(true);
    api
      .get('/auth/admin/users')
      .then(({ data }) => {
        if (data.success) {
          setUsers(data.users || []);
        }
      })
      .catch((err) => {
        setErrorMsg(err.response?.data?.message || 'Failed to load registered users.');
      })
      .finally(() => setLoading(false));
  }, [isAdmin, authLoading]);

  const handleRoleChange = async (targetUserId, nextRole) => {
    setErrorMsg('');
    setStatusMessage('');
    try {
      const { data } = await api.put(`/auth/admin/users/${targetUserId}/role`, {
        role: nextRole,
      });
      if (data.success) {
        setUsers((prev) => prev.map((u) => (u._id === targetUserId ? data.user : u)));
        setStatusMessage(t.admin.roleUpdated);
        setTimeout(() => setStatusMessage(''), 3000);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Could not update user role.');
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

  const filteredUsers = users.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.toLowerCase().includes(q)
    );
  });

  const adminCount = users.filter((u) => u.role === 'admin').length;
  const customerCount = users.length - adminCount;

  return (
    <main style={{ padding: '28px 0 64px', background: '#f9fafb', minHeight: '75vh' }}>
      <div className="container">
        {/* Header Bar */}
        <div
          className="section-header-bar"
          style={{
            background: '#ffffff',
            padding: '16px 20px',
            borderRadius: 6,
            border: '1px solid #e5e7eb',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Users size={22} color="#288937" />
            <h1 className="section-heading-upper">{t.admin.usersPageTitle}</h1>
            <span className="admin-role-tag">
              {adminCount} {t.adminBadge}
            </span>
          </div>

          <Link
            to="/admin"
            className="btn-buy-outline"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              fontSize: 12,
            }}
          >
            <ArrowLeft size={14} />
            <span>{t.admin.backToAdmin}</span>
          </Link>
        </div>

        {/* Summary Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 16,
            marginBottom: 20,
          }}
          className="admin-stats-grid"
        >
          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.totalUsers}</div>
              <div className="admin-stat-value">{users.length}</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.adminBadge}</div>
              <div className="admin-stat-value">{adminCount}</div>
            </div>
          </div>
          <div className="admin-stat-card">
            <div className="admin-stat-icon">
              <Users size={20} />
            </div>
            <div>
              <div className="admin-stat-label">{t.admin.customers}</div>
              <div className="admin-stat-value">{customerCount}</div>
            </div>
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
              marginBottom: 16,
            }}
          >
            {statusMessage}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              padding: '10px 16px',
              borderRadius: 6,
              fontSize: 13.5,
              marginBottom: 16,
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Users Table */}
        <div className="admin-panel-card">
          <div
            style={{
              padding: '14px 16px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Search size={16} color="#6b7280" />
            <input
              type="text"
              placeholder={t.admin.searchUsers}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ border: 'none', outline: 'none', width: '100%', fontSize: 14 }}
            />
          </div>

          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#6b7280' }}>Loading...</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Sign-In Method</th>
                    <th>Joined</th>
                    <th>Current Role</th>
                    <th>Change Role</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => {
                    const isSelf = u._id === user?._id;
                    return (
                      <tr key={u._id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 13.5 }}>{u.name}</strong>
                            {isSelf && (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  background: '#f3f4f6',
                                  color: '#4b5563',
                                  padding: '2px 7px',
                                  borderRadius: 999,
                                }}
                              >
                                {t.admin.youTag}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td style={{ textTransform: 'capitalize' }}>{u.authProvider || 'local'}</td>
                        <td>
                          {u.createdAt
                            ? new Date(u.createdAt).toLocaleDateString('en-IN')
                            : '—'}
                        </td>
                        <td>
                          <span
                            className={u.role === 'admin' ? 'admin-role-tag' : ''}
                            style={
                              u.role !== 'admin'
                                ? {
                                    display: 'inline-block',
                                    background: '#f3f4f6',
                                    color: '#374151',
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: '2px 8px',
                                    borderRadius: 999,
                                    textTransform: 'uppercase',
                                  }
                                : undefined
                            }
                          >
                            {u.role === 'admin' ? t.adminBadge : t.admin.customerRole}
                          </span>
                        </td>
                        <td>
                          <select
                            className="admin-select"
                            value={u.role}
                            disabled={isSelf}
                            onChange={(e) => handleRoleChange(u._id, e.target.value)}
                            title={isSelf ? t.admin.cannotChangeSelf : ''}
                          >
                            <option value="customer">{t.admin.customerRole}</option>
                            <option value="admin">{t.adminBadge}</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
