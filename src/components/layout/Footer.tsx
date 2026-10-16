import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Company branding */}
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <div className="footer-logo-icon">
                <svg
                  width="20"
                  height="20"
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
              <span>HomeCare</span>
            </Link>
            <p className="footer-description">
              La plateforme de confiance pour tous vos besoins de services à domicile : plomberie, électricité,
              nettoyage, climatisation et rénovations. Des professionnels vérifiés et assurés.
            </p>
            <div className="footer-social-links">
              <a href="#facebook" className="social-icon-btn" aria-label="Facebook">
                <span>f</span>
              </a>
              <a href="#twitter" className="social-icon-btn" aria-label="Twitter">
                <span>𝕏</span>
              </a>
              <a href="#linkedin" className="social-icon-btn" aria-label="LinkedIn">
                <span>in</span>
              </a>
              <a href="#instagram" className="social-icon-btn" aria-label="Instagram">
                <span>📷</span>
              </a>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="footer-column-title">Services</h4>
            <ul className="footer-links-list">
              <li>
                <Link to="/services" className="footer-link">Plomberie & Sanitaire</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Électricité & Éclairage</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Chauffage & Climatisation</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Nettoyage & Ménage</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Peinture & Décoration</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Serrurerie d’urgence</Link>
              </li>
            </ul>
          </div>

          {/* Company / Platform */}
          <div>
            <h4 className="footer-column-title">Plateforme</h4>
            <ul className="footer-links-list">
              <li>
                <Link to="/services" className="footer-link">Comment ça marche</Link>
              </li>
              <li>
                <Link to="/services" className="footer-link">Nos services & tarifs</Link>
              </li>
              <li>
                <Link to="/register" className="footer-link">Devenir prestataire</Link>
              </li>
              <li>
                <Link to="/dashboard" className="footer-link">Espace Client</Link>
              </li>
              <li>
                <Link to="/provider/dashboard" className="footer-link">Espace Professionnel</Link>
              </li>
              <li>
                <Link to="/admin" className="footer-link">Console d'administration</Link>
              </li>
            </ul>
          </div>

          {/* Contact info */}
          <div>
            <h4 className="footer-column-title">Contact & Support</h4>
            <ul className="footer-links-list">
              <li className="footer-contact-item">
                <span className="footer-contact-icon">📍</span>
                <span>124 Avenue des Champs-Élysées, 75008 Paris, France</span>
              </li>
              <li className="footer-contact-item">
                <span className="footer-contact-icon">📞</span>
                <span>+33 1 89 20 40 00 (Support 24/7)</span>
              </li>
              <li className="footer-contact-item">
                <span className="footer-contact-icon">✉️</span>
                <span>contact@homecare-app.fr</span>
              </li>
              <li className="footer-contact-item">
                <span className="footer-contact-icon">🛡️</span>
                <span>Garantie satisfaction et assurance décennale</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom copyright and legal */}
        <div className="footer-bottom">
          <div>
            © {currentYear} HomeCare SAS. Tous droits réservés. Plateforme sécurisée.
          </div>
          <div className="footer-legal-links">
            <a href="#terms">Conditions d’utilisation</a>
            <a href="#privacy">Politique de confidentialité</a>
            <a href="#cookies">Gestion des cookies</a>
            <a href="#mentions">Mentions légales</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
