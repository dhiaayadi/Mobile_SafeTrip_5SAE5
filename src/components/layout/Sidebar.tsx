import React from 'react';
import { NavLink } from 'react-router-dom';
import type { User, UserRole } from '../../types';
import './Sidebar.css';

interface NavItem {
  label: string;
  to: string;
  icon: string;
  badge?: string | number;
}

interface SidebarProps {
  role?: UserRole;
  currentUser?: User;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  role = 'client',
  currentUser,
  collapsed,
  onToggleCollapse,
  mobileOpen = true,
}) => {
  // Navigation config according to current active view / role
  const clientNavItems: NavItem[] = [
    { label: 'Tableau de bord', to: '/dashboard', icon: '📊' },
    { label: 'Réserver un service', to: '/booking/new', icon: '📅' },
    { label: 'Parcourir services', to: '/services', icon: '🔍' },
    { label: 'Mes messages', to: '/chat/general', icon: '💬', badge: 2 },
    { label: 'Notifications', to: '/notifications', icon: '🔔', badge: 3 },
    { label: 'Mon profil', to: '/profile', icon: '👤' },
  ];

  const providerNavItems: NavItem[] = [
    { label: 'Dashboard Pro', to: '/provider/dashboard', icon: '📈' },
    { label: 'Interventions', to: '/dashboard', icon: '🛠️' },
    { label: 'Mon Profil Pro', to: '/provider/me', icon: '⭐' },
    { label: 'Messagerie', to: '/chat/current', icon: '💬', badge: 1 },
    { label: 'Notifications', to: '/notifications', icon: '🔔' },
  ];

  const adminNavItems: NavItem[] = [
    { label: 'Vue d’ensemble', to: '/admin', icon: '🏢' },
    { label: 'Prestataires', to: '/admin/providers', icon: '👥' },
    { label: 'Litiges', to: '/admin/disputes', icon: '⚖️', badge: 4 },
    { label: 'Analytiques', to: '/admin/analytics', icon: '📉' },
    { label: 'Tous les services', to: '/services', icon: '🗂️' },
  ];

  const getNavItems = () => {
    switch (role) {
      case 'prestataire':
      case 'provider':
        return providerNavItems;
      case 'admin':
        return adminNavItems;
      case 'client':
      default:
        return clientNavItems;
    }
  };

  const navItems = getNavItems();
  const userName = currentUser
    ? (currentUser.name || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() || 'Utilisateur')
    : 'Utilisateur';
  const userInitials = currentUser
    ? `${(currentUser.firstName || currentUser.name || 'H').charAt(0)}${(currentUser.lastName || '').charAt(0)}`.toUpperCase()
    : 'HC';

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${!mobileOpen ? 'mobile-hidden' : ''}`}>
      {/* Sidebar Header */}
      <div className="sidebar-header">
        <div className="sidebar-title">
          <span>{role === 'admin' ? '🛡️ Administration' : role === 'prestataire' ? '🔧 Espace Pro' : '🏠 Espace Client'}</span>
        </div>
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? 'Agrandir la barre latérale' : 'Réduire la barre latérale'}
          aria-label="Toggle sidebar collapse"
        >
          {collapsed ? '▶' : '◀'}
        </button>
      </div>

      {/* Nav links */}
      <nav className="sidebar-nav">
        <div className="sidebar-section-title">Navigation principale</div>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard' || item.to === '/admin' || item.to === '/provider/dashboard'}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
            {item.badge !== undefined && (
              <span className="sidebar-badge">{item.badge}</span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom User summary */}
      <div className="sidebar-footer">
        <div className="sidebar-user-card" title={userName}>
          <div className="sidebar-user-avatar">
            {currentUser?.avatar ? (
              <img
                src={currentUser.avatar}
                alt={userName}
                style={{ width: '100%', height: '100%', borderRadius: '50%' }}
              />
            ) : (
              userInitials
            )}
          </div>
          <div className="sidebar-user-details">
            <span className="sidebar-user-name">{userName}</span>
            <span className="sidebar-user-role">{role}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};
