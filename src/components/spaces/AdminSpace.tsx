import React, { useState, useContext } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../App';
import type { User } from '../../types';
import './AdminSpace.css';

interface AdminSpaceProps {
  children: React.ReactNode;
  user?: User | null;
}

const navItems = [
  { icon: '🏢', label: "Vue d'ensemble", path: '/admin', end: true },
  { icon: '👥', label: 'Gestion prestataires', path: '/admin/providers' },
  { icon: '⚖️', label: 'Litiges & médiations', path: '/admin/disputes', badge: 3 },
  { icon: '📊', label: 'Analytiques', path: '/admin/analytics' },
  { icon: '💳', label: 'Transactions', path: '/admin/payments' },
  { icon: '🔔', label: 'Notifications système', path: '/admin/notifications' },
];

export const AdminSpace: React.FC<AdminSpaceProps> = ({ children, user }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path === '/admin') return "Vue d'ensemble";
    if (path.startsWith('/admin/providers')) return 'Gestion des Prestataires';
    if (path.startsWith('/admin/disputes')) return 'Litiges & Médiations';
    if (path.startsWith('/admin/analytics')) return 'Analytiques & Performance';
    if (path.startsWith('/admin/payments')) return 'Transactions';
    if (path.includes('notifications')) return 'Notifications Système';
    return 'Administration';
  };

  const initials = user ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() : 'AD';

  return (
    <div className="admin-space">
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`as-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="as-logo">
          <div className="as-logo-row">
            <span className="as-logo-icon">🛡️</span>
            <span className="as-logo-text">Home<span>Care</span></span>
            {!collapsed && <span className="as-logo-badge">ADMIN</span>}
            <button className="as-collapse-btn" onClick={() => setCollapsed(!collapsed)} style={{ marginLeft: collapsed ? 0 : 'auto' }}>
              {collapsed ? '▶' : '◀'}
            </button>
          </div>
        </div>

        {/* User mini */}
        <div className="as-user-mini">
          <div className="as-user-avatar">{initials}</div>
          <div className="as-user-info">
            <div className="as-user-name">{user ? `${user.firstName} ${user.lastName}` : 'Administrateur'}</div>
            <div className="as-user-role">🛡️ Super Administrateur</div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="as-quick-stats">
          <div className="as-stat-pill">
            <div className="as-stat-value">428</div>
            <div className="as-stat-text">Prestataires</div>
          </div>
          <div className="as-stat-pill">
            <div className="as-stat-value">6 120</div>
            <div className="as-stat-text">Clients</div>
          </div>
          <div className="as-stat-pill">
            <div className="as-stat-value">3</div>
            <div className="as-stat-text">Litiges</div>
          </div>
          <div className="as-stat-pill">
            <div className="as-stat-value">18</div>
            <div className="as-stat-text">En attente</div>
          </div>
        </div>

        <div className="as-section-title">Administration</div>
        <nav className="as-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `as-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="as-nav-icon">{item.icon}</span>
              <span className="as-nav-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className="as-nav-badge">{item.badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="as-sidebar-footer">
          <button className="as-logout-btn" onClick={handleLogout}>
            <span className="as-logout-icon">🚪</span>
            <span className="as-logout-text">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={`as-main ${collapsed ? 'collapsed' : ''}`}>
        <header className="as-topbar">
          <div className="as-topbar-left">
            <button className="as-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>☰</button>
            <div className="as-breadcrumb">
              <span>HomeCare</span>
              <span className="as-breadcrumb-sep">/</span>
              <span className="as-space-tag">🛡️ Administration</span>
              <span className="as-breadcrumb-sep">/</span>
              <span className="as-breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>
          <div className="as-topbar-right">
            <NavLink to="/admin/notifications" className="as-topbar-badge">
              🔔
              <span className="notif-dot"></span>
            </NavLink>
            <NavLink to="/admin/providers" className="as-topbar-btn secondary">
              ⏳ 18 en attente
            </NavLink>
            <NavLink to="/admin" className="as-topbar-btn">
              ⚡ Actions rapides
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                background: '#FEE2E2',
                border: '1px solid #FECACA',
                color: '#DC2626',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
              title="Se déconnecter"
            >
              <span>🚪</span>
              <span>Déconnexion</span>
            </button>
          </div>
        </header>

        <div className="as-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default AdminSpace;
