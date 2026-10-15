import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { User } from '../../types';
import './Navbar.css';

interface NavbarProps {
  currentUser?: User | null;
  unreadNotificationsCount?: number;
  onLogout?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser = {
    id: 'user-default-1',
    firstName: 'Thomas',
    lastName: 'Dubois',
    email: 'thomas.dubois@example.com',
    phone: '+33 6 12 34 56 78',
    role: 'client',
    isVerified: true,
    createdAt: '2025-01-15',
  },
  unreadNotificationsCount = 3,
  onLogout,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  // Handle scroll detection for glassmorphism shadow
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsDropdownOpen(false);
  }, [location.pathname]);

  const initials = currentUser
    ? `${currentUser.firstName.charAt(0)}${currentUser.lastName.charAt(0)}`.toUpperCase()
    : 'HC';

  const isActive = (path: string) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <header className={`navbar ${isScrolled ? 'navbar-scrolled' : ''}`}>
      <div className="container navbar-container">
        {/* Brand Logo with SVG House Icon */}
        <Link to="/" className="navbar-brand">
          <div className="brand-icon-wrapper" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 9.5L12 3l9 6.5V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9.5z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>
          <span className="brand-text">
            Home<span className="brand-accent">Care</span>
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="navbar-nav">
          <Link to="/services" className={`nav-link ${isActive('/services')}`}>
            Services
          </Link>
          <Link to="/booking/new" className={`nav-link ${isActive('/booking/new')}`}>
            Réserver
          </Link>
          <Link to="/dashboard" className={`nav-link ${isActive('/dashboard')}`}>
            Espace Client
          </Link>
          <Link to="/provider/dashboard" className={`nav-link ${isActive('/provider/dashboard')}`}>
            Espace Pro
          </Link>
          <Link to="/admin" className={`nav-link ${isActive('/admin')}`}>
            Administration
          </Link>
        </nav>

        {/* Action buttons / User Controls */}
        <div className="navbar-actions">
          {currentUser ? (
            <>
              {/* Notification Bell */}
              <Link
                to="/notifications"
                className="notification-btn"
                aria-label={`Notifications (${unreadNotificationsCount} non lues)`}
                title="Notifications"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {unreadNotificationsCount > 0 && (
                  <span className="notification-badge">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </Link>

              {/* User Avatar Menu */}
              <div className="user-menu-container" ref={dropdownRef}>
                <button
                  type="button"
                  className="avatar-btn"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  aria-expanded={isDropdownOpen}
                  aria-haspopup="true"
                >
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={`${currentUser.firstName} ${currentUser.lastName}`}
                      className="avatar-img"
                    />
                  ) : (
                    <div className="avatar-fallback">{initials}</div>
                  )}
                  <span className="user-name-preview">{currentUser.firstName}</span>
                  <span className={`dropdown-arrow ${isDropdownOpen ? 'open' : ''}`}>▼</span>
                </button>

                {isDropdownOpen && (
                  <div className="user-dropdown">
                    <div className="dropdown-header">
                      <div className="dropdown-user-name">
                        {currentUser.firstName} {currentUser.lastName}
                      </div>
                      <div className="dropdown-user-email">{currentUser.email}</div>
                      <span className="dropdown-user-role">{currentUser.role}</span>
                    </div>

                    <div className="dropdown-menu-list">
                      <Link to="/profile" className="dropdown-item">
                        <span>👤</span> Mon Profil
                      </Link>
                      <Link to="/dashboard" className="dropdown-item">
                        <span>📋</span> Mes Réservations
                      </Link>
                      <Link to="/chat/current" className="dropdown-item">
                        <span>💬</span> Messagerie
                      </Link>
                      <Link to="/notifications" className="dropdown-item">
                        <span>🔔</span> Notifications
                      </Link>
                    </div>

                    <div className="dropdown-divider" />

                    <div className="dropdown-menu-list">
                      {currentUser.role === 'admin' && (
                        <Link to="/admin" className="dropdown-item">
                          <span>⚙️</span> Panneau Admin
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsDropdownOpen(false);
                          if (onLogout) onLogout();
                        }}
                        className="dropdown-item danger"
                        style={{ width: '100%', textAlign: 'left' }}
                      >
                        <span>🚪</span> Déconnexion
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Link to="/login" className="btn btn-secondary btn-sm">
                Connexion
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Inscription
              </Link>
            </div>
          )}

          {/* Mobile hamburger menu toggle */}
          <button
            type="button"
            className="mobile-toggle"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
          >
            {isMobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      <div className={`mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
        <nav className="mobile-nav-list">
          <Link to="/" className="mobile-nav-link">
            Accueil
          </Link>
          <Link to="/services" className="mobile-nav-link">
            Explorer les Services
          </Link>
          <Link to="/booking/new" className="mobile-nav-link">
            Nouvelle Demande
          </Link>
          <Link to="/dashboard" className="mobile-nav-link">
            Tableau de Bord Client
          </Link>
          <Link to="/provider/dashboard" className="mobile-nav-link">
            Espace Prestataire
          </Link>
          <Link to="/admin" className="mobile-nav-link">
            Administration
          </Link>
        </nav>

        {!currentUser && (
          <div className="mobile-actions">
            <Link to="/login" className="btn btn-secondary" style={{ width: '100%' }}>
              Se connecter
            </Link>
            <Link to="/register" className="btn btn-primary" style={{ width: '100%' }}>
              Créer un compte
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};
