import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../App';
import './Landing.css';
import type { ServiceCategory } from '../types';

interface Testimonial {
  id: string;
  name: string;
  city: string;
  role: string;
  comment: string;
  rating: number;
  avatar: string;
  service: string;
}

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);
  const [activeTestimonial, setActiveTestimonial] = useState(0);

  const categories: ServiceCategory[] = [
    {
      id: 'plomberie',
      name: 'Plomberie',
      icon: '🔧',
      description: 'Fuites, robinetterie, chauffe-eau, débouchage urgent',
      priceStart: 'Dès 45€'
    },
    {
      id: 'electricite',
      name: 'Électricité',
      icon: '⚡',
      description: 'Pannes, mises aux normes, prises, tableaux électriques',
      priceStart: 'Dès 50€'
    },
    {
      id: 'climatisation',
      name: 'Climatisation',
      icon: '❄️',
      description: 'Entretien annuel, recharge gaz, dépannage pompe à chaleur',
      priceStart: 'Dès 65€'
    },
    {
      id: 'nettoyage',
      name: 'Nettoyage',
      icon: '🧹',
      description: 'Ménage à domicile, vitres, fin de bail, désinfection',
      priceStart: 'Dès 25€/h'
    },
    {
      id: 'peinture',
      name: 'Peinture',
      icon: '🎨',
      description: 'Rénovation murs et plafonds, enduit, lasure, façade',
      priceStart: 'Dès 30€/m²'
    },
    {
      id: 'menuiserie',
      name: 'Menuiserie',
      icon: '🪚',
      description: 'Pose parquet, portes, dressings, réparation meubles',
      priceStart: 'Dès 55€'
    },
    {
      id: 'serrurerie',
      name: 'Serrurerie',
      icon: '🔑',
      description: 'Dépannage 24/7, blindage, remplacement cylindres',
      priceStart: 'Dès 60€'
    },
    {
      id: 'electromenager',
      name: 'Électroménager',
      icon: '🔌',
      description: 'Réparation lave-linge, lave-vaisselle, four et réfrigérateur',
      priceStart: 'Dès 40€'
    }
  ];

  const steps = [
    {
      number: '01',
      title: 'Décrivez votre besoin',
      description: 'Indiquez la catégorie, détaillez le problème avec des photos et choisissez votre niveau d’urgence.',
      icon: '📝'
    },
    {
      number: '02',
      title: 'Trouvez un artisan certifié',
      description: 'Comparez les profils vérifiés, notes d’évaluation, compétences et tarifs transparents.',
      icon: '🔍'
    },
    {
      number: '03',
      title: 'Réservez votre créneau',
      description: 'Sélectionnez l’heure et le jour qui vous conviennent dans le planning en temps réel.',
      icon: '📅'
    },
    {
      number: '04',
      title: 'Payez en toute sécurité',
      description: 'Vos fonds sont protégés et débloqués au prestataire seulement après confirmation de votre satisfaction.',
      icon: '🛡️'
    }
  ];

  const stats = [
    { value: '1 000+', label: 'Prestataires vérifiés', icon: '👷' },
    { value: '5 000+', label: 'Services réalisés', icon: '✨' },
    { value: '4.8 / 5', label: 'Satisfaction globale', icon: '⭐' },
    { value: '24/7', label: 'Disponibilité & Urgences', icon: '⏱️' }
  ];

  const testimonials: Testimonial[] = [
    {
      id: '1',
      name: 'Camille Dupont',
      city: 'Paris 15e',
      role: 'Particulier',
      comment: 'Une fuite sous l’évier le samedi soir ! En 45 minutes, Thomas est intervenu avec le matériel adéquat. Tarif clair et sans mauvaise surprise. Je recommande les yeux fermés !',
      rating: 5,
      avatar: '👩',
      service: 'Plomberie d’urgence'
    },
    {
      id: '2',
      name: 'Karim Benali',
      city: 'Lyon 3e',
      role: 'Propriétaire bailleur',
      comment: 'J’ai fait appel à HomeCare pour rénover le système électrique et la peinture d’un studio. Artisans ponctuels, soignés et plateforme très intuitive pour suivre l’avancement.',
      rating: 5,
      avatar: '👨',
      service: 'Électricité & Peinture'
    },
    {
      id: '3',
      name: 'Hélène Vasseur',
      city: 'Bordeaux Centre',
      role: 'Locataire',
      comment: 'Serrure bloquée en rentrant du travail. L’artisan a été prévenu en direct et est arrivé en 25 minutes chrono. Le paiement bloqué jusqu’à validation m’a vraiment rassurée.',
      rating: 5,
      avatar: '👩‍🦰',
      service: 'Serrurerie 24/7'
    }
  ];

  const handleNextTestimonial = () => {
    setActiveTestimonial((prev) => (prev + 1) % testimonials.length);
  };

  const handlePrevTestimonial = () => {
    setActiveTestimonial((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  };

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-container">
          <div className="hero-content">
            <div className="hero-pill">
              <span className="hero-pill-pulse"></span>
              <span>Plateforme certifiée de dépannage & travaux à domicile</span>
            </div>

            <h1 className="hero-headline">
              Services à Domicile, <span className="hero-headline-gradient">Simplifiés</span>
            </h1>

            <p className="hero-description">
              Trouvez rapidement des professionnels qualifiés, vérifiés et évalués par votre communauté.
              Réservation immédiate, intervention garantie et paiement sécurisé après satisfaction.
            </p>

            <div className="hero-buttons">
              {currentUser?.role === 'client' ? (
                <button
                  type="button"
                  onClick={() => navigate('/booking/new')}
                  className="hc-btn hc-btn-primary hero-btn-main"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <span>Réserver un service</span>
                  <span className="hero-btn-arrow">→</span>
                </button>
              ) : currentUser?.role === 'prestataire' ? (
                <button
                  type="button"
                  onClick={() => navigate('/provider/dashboard')}
                  className="hc-btn hc-btn-primary hero-btn-main"
                  style={{ border: 'none', cursor: 'pointer', background: '#059669' }}
                >
                  <span>Accéder à mon Espace Pro</span>
                  <span className="hero-btn-arrow">→</span>
                </button>
              ) : currentUser?.role === 'admin' ? (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hc-btn hc-btn-primary hero-btn-main"
                  style={{ border: 'none', cursor: 'pointer', background: '#7C3AED' }}
                >
                  <span>Console Administrateur</span>
                  <span className="hero-btn-arrow">→</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="hc-btn hc-btn-primary hero-btn-main"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <span>Créer un compte</span>
                  <span className="hero-btn-arrow">→</span>
                </button>
              )}
              <a href="#how-it-works" className="hc-btn hc-btn-secondary hero-btn-sub">
                <span>Découvrir le fonctionnement</span>
              </a>
            </div>

            <div className="hero-trust-row">
              <div className="trust-item">
                <span className="trust-check">✓</span>
                <span>Artisans 100% vérifiés (Identité & Assurance)</span>
              </div>
              <div className="trust-item">
                <span className="trust-check">✓</span>
                <span>Tarifs transparents & sans surprise</span>
              </div>
              <div className="trust-item">
                <span className="trust-check">✓</span>
                <span>Paiement sécurisé avec séquestre</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it Works Section */}
      <section id="how-it-works" className="how-section">
        <div className="landing-inner">
          <div className="section-head">
            <span className="section-eyebrow">Simplicité & Sécurité</span>
            <h2 className="section-main-title">Comment fonctionne HomeCare ?</h2>
            <p className="section-main-desc">
              Un parcours 100% digitalisé pour trouver le bon professionnel sans stress en 4 étapes claires.
            </p>
          </div>

          <div className="steps-container">
            {steps.map((step) => (
              <div key={step.number} className="step-card">
                <div className="step-card-header">
                  <span className="step-badge">{step.number}</span>
                  <div className="step-icon-bubble">{step.icon}</div>
                </div>
                <h3 className="step-card-title">{step.title}</h3>
                <p className="step-card-text">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Service Categories Grid */}
      <section className="categories-section">
        <div className="landing-inner">
          <div className="section-head">
            <span className="section-eyebrow">Nos Métiers</span>
            <h2 className="section-main-title">Choisissez le service adapté à votre besoin</h2>
            <p className="section-main-desc">
              Des spécialistes équipés pour intervenir en urgence ou pour vos projets planifiés.
            </p>
          </div>

          <div className="categories-grid">
            {categories.map((cat) => (
              <div
                key={cat.id}
                onClick={() => {
                  if (currentUser?.role === 'client') {
                    navigate(`/booking/new?category=${cat.id}`);
                  } else if (currentUser?.role === 'prestataire') {
                    navigate('/provider/requests');
                  } else if (currentUser?.role === 'admin') {
                    navigate('/admin');
                  } else {
                    navigate('/register');
                  }
                }}
                className="category-card"
                style={{ cursor: 'pointer' }}
              >
                <div className="category-top">
                  <div className="category-emoji-frame">{cat.icon}</div>
                  <span className="category-price-tag">{cat.priceStart}</span>
                </div>
                <h3 className="category-name">{cat.name}</h3>
                <p className="category-desc">{cat.description}</p>
                <div className="category-link-text">
                  <span>
                    {currentUser?.role === 'client'
                      ? 'Réserver ce service'
                      : currentUser?.role === 'prestataire'
                      ? 'Voir les demandes pro'
                      : 'Créer un compte pour réserver'}
                  </span>
                  <span className="cat-arrow">→</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="stats-section">
        <div className="landing-inner">
          <div className="stats-grid">
            {stats.map((stat, i) => (
              <div key={i} className="stat-box">
                <div className="stat-emoji">{stat.icon}</div>
                <div className="stat-metric">{stat.value}</div>
                <div className="stat-title">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="testimonials-section">
        <div className="landing-inner">
          <div className="section-head">
            <span className="section-eyebrow">Témoignages Vérifiés</span>
            <h2 className="section-main-title">La confiance de nos clients</h2>
            <p className="section-main-desc">
              Découvrez les retours d'expérience authentiques de particuliers et professionnels.
            </p>
          </div>

          <div className="testimonial-slider-card">
            <div className="testimonial-rating-stars">
              {'★'.repeat(testimonials[activeTestimonial].rating)}
            </div>
            <p className="testimonial-quote">
              “{testimonials[activeTestimonial].comment}”
            </p>

            <div className="testimonial-profile">
              <div className="testimonial-avatar">
                {testimonials[activeTestimonial].avatar}
              </div>
              <div className="testimonial-meta">
                <div className="testimonial-name">{testimonials[activeTestimonial].name}</div>
                <div className="testimonial-role-city">
                  {testimonials[activeTestimonial].role} • {testimonials[activeTestimonial].city}
                </div>
              </div>
              <div className="testimonial-service-tag">
                {testimonials[activeTestimonial].service}
              </div>
            </div>

            <div className="carousel-navigation">
              <button
                type="button"
                className="carousel-control-btn"
                onClick={handlePrevTestimonial}
                aria-label="Témoignage précédent"
              >
                ‹
              </button>
              <div className="carousel-dots">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`carousel-dot-btn ${idx === activeTestimonial ? 'active' : ''}`}
                    onClick={() => setActiveTestimonial(idx)}
                    aria-label={`Aller au témoignage ${idx + 1}`}
                  />
                ))}
              </div>
              <button
                type="button"
                className="carousel-control-btn"
                onClick={handleNextTestimonial}
                aria-label="Témoignage suivant"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-banner-section">
        <div className="landing-inner">
          <div className="cta-banner-box">
            <div className="cta-banner-text">
              <h2 className="cta-banner-heading">Prêt à trouver votre prestataire de confiance ?</h2>
              <p className="cta-banner-subheading">
                Publiez votre demande gratuitement en 2 minutes ou rejoignez notre réseau d'artisans partenaires.
              </p>
            </div>
            <div className="cta-banner-actions">
              {currentUser?.role === 'client' ? (
                <button
                  type="button"
                  onClick={() => navigate('/booking/new')}
                  className="hc-btn hc-btn-white"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Faire une demande
                </button>
              ) : currentUser?.role === 'prestataire' ? (
                <button
                  type="button"
                  onClick={() => navigate('/provider/dashboard')}
                  className="hc-btn hc-btn-white"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Mon Espace Pro
                </button>
              ) : currentUser?.role === 'admin' ? (
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hc-btn hc-btn-white"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Console Admin
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="hc-btn hc-btn-white"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Créer un compte client
                </button>
              )}
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="hc-btn hc-btn-outline-white"
                  style={{ cursor: 'pointer' }}
                >
                  Devenir prestataire
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
