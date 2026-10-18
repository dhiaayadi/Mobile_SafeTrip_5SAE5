import React, { useState } from 'react';
import { Outlet, useLocation, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import type { User, UserRole } from '../../types';
import './DashboardLayout.css';

interface DashboardLayoutProps {
  children?: React.ReactNode;
  userRole?: UserRole;
  currentUser?: User;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  userRole = 'client',
  currentUser,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Determine current active section for breadcrumbs
  const getBreadcrumbTitle = () => {
    const path = location.pathname;
    if (path.startsWith('/admin/providers')) return 'Gestion des Prestataires';
    if (path.startsWith('/admin/disputes')) return 'Gestion des Litiges';
    if (path.startsWith('/admin/analytics')) return 'Analytiques & Performance';
    if (path.startsWith('/admin')) return 'Console Administrateur';
    if (path.startsWith('/provider/dashboard')) return 'Tableau de Bord Prestataire';
    if (path.startsWith('/booking/new')) return 'Nouvelle Réservation';
    if (path.startsWith('/booking')) return 'Détails de la Réservation';
    if (path.startsWith('/chat')) return 'Messagerie Directe';
    if (path.startsWith('/notifications')) return 'Centre de Notifications';
    if (path.startsWith('/profile')) return 'Profil Utilisateur';
    return 'Tableau de Bord Client';
  };

  // Determine role based on URL if not explicitly provided
  let effectiveRole: UserRole = userRole;
  if (location.pathname.startsWith('/admin')) {
    effectiveRole = 'admin';
  } else if (location.pathname.startsWith('/provider')) {
    effectiveRole = 'prestataire';
  }

  return (
    <div className="dashboard-layout">
      {/* Mobile Backdrop */}
      <div
        className={`sidebar-overlay ${mobileSidebarOpen ? 'active' : ''}`}
        onClick={() => setMobileSidebarOpen(false)}
        aria-hidden="true"
      />

      {/* Persistent Sidebar */}
      <Sidebar
        role={effectiveRole}
        currentUser={currentUser}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((prev) => !prev)}
        mobileOpen={mobileSidebarOpen}
      />

      {/* Main Content Area */}
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="dashboard-breadcrumb">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMobileSidebarOpen((prev) => !prev)}
              style={{ display: 'none', marginRight: '0.5rem' }}
              aria-label="Toggle mobile menu"
            >
              ☰
            </button>
            <Link to="/" style={{ color: 'var(--color-text-muted)' }}>
              HomeCare
            </Link>
            <span className="separator">/</span>
            <span className="current">{getBreadcrumbTitle()}</span>
          </div>

          <div className="dashboard-actions">
            <Link to="/booking/new" className="btn btn-primary btn-sm">
              + Nouvelle Demande
            </Link>
          </div>
        </header>

        <section className="dashboard-content">
          {children || <Outlet />}
        </section>
      </main>
    </div>
  );
};
