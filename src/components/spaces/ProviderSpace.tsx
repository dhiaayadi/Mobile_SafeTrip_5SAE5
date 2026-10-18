import React, { useState, useContext } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import type { User } from '../../types';
import './ProviderSpace.css';

interface ProviderSpaceProps {
  children: React.ReactNode;
  user?: User | null;
}

interface NavItem {
  icon: string;
  label: string;
  path: string;
  end?: boolean;
  badge?: number;
}

const navItems: NavItem[] = [
  { icon: '📊', label: 'Tableau de bord', path: '/provider/dashboard', end: true },
  { icon: '📅', label: 'Mon Planning', path: '/bookings' },
  { icon: '💬', label: 'Messagerie instantanée', path: '/chat/1', badge: 2 },
  { icon: '📍', label: 'Suivi & Trajet GPS', path: '/tracking/1' },
  { icon: '👤', label: 'Mon profil pro', path: '/provider/profile' },
];

export const ProviderSpace: React.FC<ProviderSpaceProps> = ({ children, user }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/chat')) return 'Messagerie instantanée';
    if (path.startsWith('/tracking')) return 'Suivi & Trajet GPS';
    if (path.includes('profile')) return 'Mon Profil Pro';
    return 'Tableau de bord Pro';
  };

  const displayName = user?.name || [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Prestataire';
  const initials = displayName.split(' ').map(p => p[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || 'P';

  return (
    <div className="provider-space">
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 99 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`ps-sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="ps-logo">
          <div className="ps-logo-row">
            <span className="ps-logo-icon">🔧</span>
            <span className="ps-logo-text">Home<span>Care</span> Pro</span>
            <button
              className="ps-collapse-btn"
              onClick={() => setCollapsed(!collapsed)}
              title={collapsed ? 'Agrandir' : 'Réduire'}
            >
              {collapsed ? '▶' : '◀'}
            </button>
          </div>
        </div>

        {/* User mini */}
        <div className="ps-user-mini">
          <div className="ps-user-avatar">{initials}</div>
          <div className="ps-user-info">
            <div className="ps-user-name">{displayName}</div>
            <div className="ps-user-role">
              {(user as any)?.specialty ? `${(user as any).specialty} ✓` : 'Artisan Certifié ✓'}
            </div>
          </div>
        </div>

        {/* Availability toggle */}
        <div className="ps-availability">
          {collapsed ? (
            <div className={isOnline ? 'ps-online-dot' : 'ps-offline-dot'} />
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className={isOnline ? 'ps-online-dot' : 'ps-offline-dot'} />
                <span className="ps-status-text">
                  {isOnline ? '🟢 En ligne' : '⚪ Hors ligne'}
                </span>
              </div>
              <button
                onClick={() => setIsOnline(!isOnline)}
                style={{
                  background: isOnline ? 'rgba(52,211,153,0.2)' : 'rgba(156,163,175,0.2)',
                  border: 'none',
                  borderRadius: 8,
                  padding: '4px 8px',
                  cursor: 'pointer',
                  color: isOnline ? '#34D399' : '#9CA3AF',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                {isOnline ? 'Pause' : 'Activer'}
              </button>
            </>
          )}
        </div>

        <div className="ps-section-title">Navigation</div>
        <nav className="ps-nav">
          {navItems.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) => `ps-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <span className="ps-nav-icon">{item.icon}</span>
              <span className="ps-nav-label">{item.label}</span>
              {item.badge !== undefined && (
                <span className="ps-nav-badge">{item.badge}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="ps-sidebar-footer">
          <button className="ps-logout-btn" onClick={handleLogout}>
            <span className="cs-logout-icon">🚪</span>
            <span className="cs-logout-text">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className={`ps-main ${collapsed ? 'collapsed' : ''}`}>
        <header className="ps-topbar">
          <div className="ps-topbar-left">
            <button className="ps-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)}>☰</button>
            <div className="ps-breadcrumb">
              <span>HomeCare</span>
              <span className="ps-breadcrumb-sep">/</span>
              <span className="ps-space-tag">Espace Pro</span>
              <span className="ps-breadcrumb-sep">/</span>
              <span className="ps-breadcrumb-current">{getPageTitle()}</span>
            </div>
          </div>
          <div className="ps-topbar-right">
            <NavLink
              to="/chat/1"
              className="ps-topbar-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: '#EFF6FF',
                color: '#1D4ED8',
                border: '1px solid #BFDBFE',
              }}
            >
              💬 Messagerie (2)
            </NavLink>
            <NavLink to="/provider/profile" className="ps-topbar-btn">
              👤 Mon profil pro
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

        <div className="ps-content">
          {children}
        </div>
      </main>
    </div>
  );
};

export default ProviderSpace;
