import React, { useState, useContext } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../App';
import type { User } from '../../types';
import './ClientSpace.css';

interface ClientSpaceProps {
  children: React.ReactNode;
  user?: User | null;
}

const navItems = [
  { icon: '📊', label: 'Tableau de bord', path: '/dashboard', end: true },
  { icon: '➕', label: 'Nouvelle demande', path: '/booking/new' },
  { icon: '📋', label: 'Mes réservations', path: '/bookings' },
  { icon: '📍', label: 'Suivi en direct', path: '/tracking/1' },
  { icon: '💬', label: 'Messages', path: '/chat/1', badge: 2 },
  { icon: '🔔', label: 'Notifications', path: '/notifications', badge: 3 },
  { icon: '💳', label: 'Paiements', path: '/payment/HC-2026-8942' },
  { icon: '⭐', label: 'Mes avis', path: '/reviews' },
  { icon: '👤', label: 'Mon profil', path: '/profile' },
];

export const ClientSpace: React.FC<ClientSpaceProps> = ({ children, user }) => {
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
    if (path === '/dashboard') return 'Tableau de bord';
    if (path.startsWith('/booking/new')) return 'Nouvelle demande';
    if (path.startsWith('/bookings')) return 'Mes réservations';
    if (path.startsWith('/tracking')) return 'Suivi en direct';
    if (path.startsWith('/chat')) return 'Messagerie';
    if (path.startsWith('/notifications')) return 'Notifications';
    if (path.startsWith('/payment')) return 'Paiement sécurisé';
    if (path === '/reviews') return 'Mes avis';
    if (path.startsWith('/review')) return 'Laisser un avis';
    if (path.startsWith('/profile')) return 'Mon profil';
    return 'Espace Client';
  };

  const displayName = user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Client';
  const initials = displayName.split(' ').map(p => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'C';

  return (
    <div className="client-space">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`cs-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Logo + collapse */}
        <div className="cs-logo">
          <div className="cs-logo-row">
            <span className="cs-logo-icon">🏠</span>
            <span className="cs-logo-text">Home<span>Care</span></span>
            <button
              className="cs-collapse-btn"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Agrandir' : 'Réduire'}
            >
              {collapsed ? '▶' : '◀'}
            </button>
          </div>
        </div>

        {/* User mini */}
        <div className="cs-user-mini">
          <div className="cs-user-avatar">{initials}</div>
          <div className="cs-user-info">
            <div className="cs-user-name">{displayName}</div>
            <div className="cs-user-role">Espace Client</div>
          </div>
        </div>

        {/* Nav */}
        <div className="cs-section-title">Navigation</div>
        <nav className="cs-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `cs-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="cs-nav-icon">{item.icon}</span>
              <span className="cs-nav-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className="cs-nav-badge">{item.badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className="cs-sidebar-footer">
          <button className="cs-logout-btn" onClick={handleLogout}>
            <span className="cs-logout-icon">🚪</span>
            <span className="cs-logout-text">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={`cs-main ${collapsed ? 'collapsed' : ''}`}>
        {/* Topbar */}
        <header className="cs-topbar">
          <div className="cs-topbar-left">
            <button className="cs-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>☰</button>
            <div className="cs-breadcrumb">
              <span>HomeCare</span>
              <span className="cs-breadcrumb-sep">/</span>
              <span className="cs-space-tag">Espace Client</span>
              <span className="cs-breadcrumb-sep">/</span>
              <span className="cs-breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>
          <div className="cs-topbar-right">
            <NavLink to="/notifications" className="cs-topbar-badge" title="Notifications">
              🔔
              <span className="notif-dot"></span>
            </NavLink>
            <NavLink to="/booking/new" className="cs-topbar-btn">
              + Nouvelle demande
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

        {/* Content */}
        <div className="cs-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default ClientSpace;
