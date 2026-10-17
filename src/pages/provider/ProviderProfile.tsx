import React, { useState, useContext, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../../App';
import './ProviderProfile.css';
import type { Provider, Review } from '../../types';

export const ProviderProfile: React.FC = () => {
  const navigate = useNavigate();
  const { id: paramId } = useParams<{ id?: string }>();
  const { user: currentUser } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState<'about' | 'reviews' | 'availability'>('about');
  const [selectedDay, setSelectedDay] = useState<string>('Lundi');
  const [profileData, setProfileData] = useState<any>(null);

  const targetId = paramId || (currentUser?.role === 'prestataire' ? currentUser?.id : null);

  useEffect(() => {
    if (targetId) {
      fetch(`http://localhost:5000/api/providers/${targetId}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.provider) {
            setProfileData(data.provider);
          }
        })
        .catch(() => {});
    }
  }, [targetId]);

  const providerName =
    profileData?.name ||
    [profileData?.firstName, profileData?.lastName].filter(Boolean).join(' ') ||
    (currentUser?.role === 'prestataire' ? (currentUser.name || [currentUser.firstName, currentUser.lastName].filter(Boolean).join(' ')) : 'Laurent Moreau');

  const provider: Provider = {
    id: profileData?.id || currentUser?.id || 'prov-204',
    name: providerName,
    email: profileData?.email || currentUser?.email || 'pro@homecare.com',
    phone: profileData?.phone || currentUser?.phone || '06 78 90 12 34',
    role: 'provider',
    avatarUrl: profileData?.avatarUrl || currentUser?.avatarUrl || '👨‍🔧',
    title: profileData?.title || 'Artisan Professionnel Certifié',
    businessName: profileData?.businessName || currentUser?.companyName || 'HomeCare Services Pro',
    bio: profileData?.bio || `Artisan professionnel vérifié sur HomeCare. Prestations soignées et garanties.`,
    hourlyRate: profileData?.hourlyRate ? Number(profileData.hourlyRate) : 50,
    rating: profileData?.rating ? Number(profileData.rating) : 5.0,
    reviewsCount: profileData?.reviewsCount ?? 0,
    trustScore: profileData?.trustScore ? Number(profileData.trustScore) : 98,
    responseTime: profileData?.responseTime || '< 15 min',
    completedJobs: profileData?.completedJobs ?? 0,
    verified: true,
    badges: profileData?.badges || ['Vérifié HomeCare', 'Artisan Certifié', 'Intervention Rapide'],
    specialties: profileData?.specialties || (profileData?.specialty ? [profileData.specialty] : ['Services']),
    distance: profileData?.location?.city ? `Secteur ${profileData.location.city}` : 'À proximité',
    workingHours: {
      'Lundi': { start: '08:00', end: '19:00', active: true },
      'Mardi': { start: '08:00', end: '19:00', active: true },
      'Mercredi': { start: '08:00', end: '19:00', active: true },
      'Jeudi': { start: '08:00', end: '19:00', active: true },
      'Vendredi': { start: '08:00', end: '19:00', active: true },
      'Samedi': { start: '09:00', end: '17:00', active: true },
      'Dimanche': { start: '00:00', end: '00:00', active: false }
    },
    reviews: [
      {
        id: 'rev-1',
        authorName: 'Sami Ben Amor',
        rating: 5,
        date: 'Hier',
        comment: 'Très bonne intervention, rapide et efficace.',
        serviceCategory: profileData?.specialty || 'Service'
      }
    ]
  };

  const sampleSlots = [
    { time: '08:30 - 10:30', available: true },
    { time: '11:00 - 13:00', available: false },
    { time: '14:00 - 16:00', available: true },
    { time: '16:30 - 18:30', available: true }
  ];

  return (
    <div className="hc-prov-profile-page">
      <div className="hc-prov-container">
        {/* Profile Hero Header */}
        <div className="hc-prov-header-card">
          <div className="hc-prov-header-bg"></div>
          <div className="hc-prov-header-content">
            <div className="hc-prov-main-info">
              <div className="hc-prov-avatar-container">
                <span className="hc-prov-avatar">{provider.avatarUrl}</span>
                <span className="hc-prov-online-dot" title="Actuellement disponible"></span>
              </div>

              <div className="hc-prov-title-block">
                <div className="hc-prov-name-row">
                  <h1 className="hc-prov-name">{provider.name}</h1>
                  {provider.verified && (
                    <span className="hc-prov-verified-tag" title="Identité et assurances vérifiées par HomeCare">
                      ✓ Vérifié
                    </span>
                  )}
                </div>
                <div className="hc-prov-business-title">{provider.title}</div>
                <div className="hc-prov-company-meta">
                  <span>🏢 {provider.businessName}</span>
                  <span>•</span>
                  <span>📍 {provider.distance}</span>
                </div>

                <div className="hc-prov-badges-wrap">
                  {provider.badges.map((b, i) => (
                    <span key={i} className="hc-prov-badge">
                      🎖️ {b}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick action buttons in header */}
            <div className="hc-prov-header-actions">
              <div className="hc-prov-pricing-highlight">
                <span className="hc-price-figure">{provider.hourlyRate}€</span>
                <span className="hc-price-unit">/ heure</span>
              </div>
              {currentUser?.role === 'client' ? (
                <button
                  type="button"
                  onClick={() => navigate(`/booking/new?providerId=${provider.id}`)}
                  className="hc-btn hc-btn-primary hc-btn-book"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <span>Réserver une intervention</span>
                  <span>→</span>
                </button>
              ) : currentUser?.role === 'prestataire' ? (
                <button
                  type="button"
                  onClick={() => navigate('/provider/planning')}
                  className="hc-btn hc-btn-primary hc-btn-book"
                  style={{ border: 'none', cursor: 'pointer', background: '#059669' }}
                >
                  <span>Mon planning</span>
                  <span>→</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="hc-btn hc-btn-primary hc-btn-book"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <span>S'inscrire pour réserver</span>
                  <span>→</span>
                </button>
              )}
              <button
                type="button"
                className="hc-btn hc-btn-secondary hc-btn-contact"
                onClick={() => alert(`Contacter ${provider.name} au ${provider.phone} ou via la messagerie instantanée.`)}
              >
                <span>💬 Poser une question</span>
              </button>
            </div>
          </div>
        </div>

        {/* Stats Row */}
        <div className="hc-prov-stats-grid">
          <div className="hc-prov-stat-card">
            <div className="hc-stat-icon-wrap">⭐</div>
            <div className="hc-stat-number">{provider.rating} / 5</div>
            <div className="hc-stat-caption">{provider.reviewsCount} avis certifiés</div>
          </div>

          <div className="hc-prov-stat-card">
            <div className="hc-stat-icon-wrap">🛡️</div>
            <div className="hc-stat-number">{provider.trustScore}%</div>
            <div className="hc-stat-caption">Score de Confiance</div>
          </div>

          <div className="hc-prov-stat-card">
            <div className="hc-stat-icon-wrap">⚡</div>
            <div className="hc-stat-number">{provider.responseTime}</div>
            <div className="hc-stat-caption">Délai de réponse moyen</div>
          </div>

          <div className="hc-prov-stat-card">
            <div className="hc-stat-icon-wrap">🔧</div>
            <div className="hc-stat-number">{provider.completedJobs}+</div>
            <div className="hc-stat-caption">Missions réussies</div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="hc-prov-nav-tabs">
          <button
            type="button"
            className={`hc-prov-tab-btn ${activeTab === 'about' ? 'active' : ''}`}
            onClick={() => setActiveTab('about')}
          >
            À propos & Spécialités
          </button>
          <button
            type="button"
            className={`hc-prov-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
            onClick={() => setActiveTab('reviews')}
          >
            Avis clients ({provider.reviewsCount})
          </button>
          <button
            type="button"
            className={`hc-prov-tab-btn ${activeTab === 'availability' ? 'active' : ''}`}
            onClick={() => setActiveTab('availability')}
          >
            Disponibilités & Horaires
          </button>
        </div>

        {/* Tab Contents */}
        <div className="hc-prov-body-layout">
          <div className="hc-prov-main-content">
            {/* ABOUT TAB */}
            {activeTab === 'about' && (
              <div className="hc-prov-tab-panel">
                <div className="hc-panel-section">
                  <h2 className="hc-panel-title">Présentation du professionnel</h2>
                  <p className="hc-prov-bio-text">{provider.bio}</p>
                </div>

                <div className="hc-panel-section">
                  <h2 className="hc-panel-title">Spécialités & Domaines d'intervention</h2>
                  <div className="hc-prov-spec-chips">
                    {(provider.specialties ?? []).map((spec, i) => (
                      <span key={i} className="hc-spec-chip">
                        ✓ {spec}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="hc-panel-section">
                  <h2 className="hc-panel-title">Garanties & Assurances vérifiées</h2>
                  <div className="hc-guarantees-grid">
                    <div className="hc-guarantee-card">
                      <span className="hc-g-icon">📄</span>
                      <div>
                        <div className="hc-g-title">Assurance Décennale</div>
                        <div className="hc-g-desc">Valide jusqu'en déc. 2026 (SMABTP N° 4819283)</div>
                      </div>
                    </div>
                    <div className="hc-guarantee-card">
                      <span className="hc-g-icon">🆔</span>
                      <div>
                        <div className="hc-g-title">Identité & Casier vérifiés</div>
                        <div className="hc-g-desc">Certificat de vérification HomeCare Security</div>
                      </div>
                    </div>
                    <div className="hc-guarantee-card">
                      <span className="hc-g-icon">💳</span>
                      <div>
                        <div className="hc-g-title">Paiement Garanti</div>
                        <div className="hc-g-desc">Fonds bloqués jusqu'à votre accord final</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* REVIEWS TAB */}
            {activeTab === 'reviews' && (
              <div className="hc-prov-tab-panel">
                <div className="hc-reviews-summary-bar">
                  <div className="hc-big-rating">
                    <span className="hc-big-number">{provider.rating}</span>
                    <div className="hc-big-stars">★★★★★</div>
                    <span className="hc-big-sub">Sur 148 évaluations certifiées</span>
                  </div>
                  <div className="hc-rating-bars">
                    <div className="hc-bar-row">
                      <span>5 étoiles</span>
                      <div className="hc-bar-track"><div className="hc-bar-fill" style={{ width: '92%' }}></div></div>
                      <span>92%</span>
                    </div>
                    <div className="hc-bar-row">
                      <span>4 étoiles</span>
                      <div className="hc-bar-track"><div className="hc-bar-fill" style={{ width: '7%' }}></div></div>
                      <span>7%</span>
                    </div>
                    <div className="hc-bar-row">
                      <span>3 étoiles ou moins</span>
                      <div className="hc-bar-track"><div className="hc-bar-fill" style={{ width: '1%' }}></div></div>
                      <span>1%</span>
                    </div>
                  </div>
                </div>

                <div className="hc-reviews-feed">
                  {provider.reviews?.map((rev: Review) => (
                    <div key={rev.id} className="hc-review-item">
                      <div className="hc-rev-header">
                        <div className="hc-rev-author">
                          <span className="hc-rev-avatar">👤</span>
                          <div>
                            <div className="hc-rev-name">{rev.authorName}</div>
                            <div className="hc-rev-date">{rev.date}</div>
                          </div>
                        </div>
                        <div className="hc-rev-stars">{'★'.repeat(rev.rating)}</div>
                      </div>
                      {rev.serviceCategory && (
                        <span className="hc-rev-category-tag">{rev.serviceCategory}</span>
                      )}
                      <p className="hc-rev-text">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AVAILABILITY TAB */}
            {activeTab === 'availability' && (
              <div className="hc-prov-tab-panel">
                <div className="hc-panel-section">
                  <h2 className="hc-panel-title">Horaires habituels d'intervention</h2>
                  <div className="hc-schedule-table">
                    {Object.entries(provider.workingHours || {}).map(([day, hours]) => (
                      <div
                        key={day}
                        className={`hc-schedule-row ${selectedDay === day ? 'active-day' : ''}`}
                        onClick={() => setSelectedDay(day)}
                      >
                        <span className="hc-sch-day">{day}</span>
                        <span className={`hc-sch-hours ${hours.active ? 'open' : 'closed'}`}>
                          {hours.active ? `${hours.start} - ${hours.end}` : 'Fermé / Urgences seulement'}
                        </span>
                        <span className="hc-sch-indicator">{hours.active ? 'Disponible' : 'Indisponible'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="hc-panel-section">
                  <h2 className="hc-panel-title">Créneaux indicatifs pour : {selectedDay}</h2>
                  <div className="hc-slots-demo-grid">
                    {sampleSlots.map((slot, idx) => (
                      <div
                        key={idx}
                        className={`hc-slot-badge ${slot.available ? 'available' : 'booked'}`}
                      >
                        <span>🕒 {slot.time}</span>
                        <span>{slot.available ? 'Libre' : 'Réservé'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky Booking Card */}
          <div className="hc-prov-booking-sidebar">
            <div className="hc-sticky-booking-card">
              <div className="hc-card-price-row">
                <div>
                  <span className="hc-card-bold-price">{provider.hourlyRate}€</span>
                  <span className="hc-card-sub-price"> / h TTC</span>
                </div>
                <span className="hc-card-badge-disp">Disponible aujourd'hui</span>
              </div>

              <div className="hc-booking-perks">
                <div className="hc-perk">
                  <span className="hc-perk-icon">⚡</span>
                  <span>Intervention sous 24h ou en urgence</span>
                </div>
                <div className="hc-perk">
                  <span className="hc-perk-icon">🛡️</span>
                  <span>Assurance décennale comprise</span>
                </div>
                <div className="hc-perk">
                  <span className="hc-perk-icon">🔒</span>
                  <span>Paiement sécurisé sans prélèvement immédiat</span>
                </div>
              </div>

              {currentUser?.role === 'client' ? (
                <button
                  type="button"
                  onClick={() => navigate(`/booking/new?providerId=${provider.id}`)}
                  className="hc-btn hc-btn-primary hc-w-full hc-book-now-btn"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Réserver avec {provider.name}
                </button>
              ) : currentUser?.role === 'prestataire' ? (
                <button
                  type="button"
                  onClick={() => navigate('/provider/planning')}
                  className="hc-btn hc-btn-primary hc-w-full hc-book-now-btn"
                  style={{ border: 'none', cursor: 'pointer', background: '#059669' }}
                >
                  Accéder à mon planning
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="hc-btn hc-btn-primary hc-w-full hc-book-now-btn"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Créer un compte pour réserver
                </button>
              )}

              <p className="hc-booking-fineprint">
                Devis gratuit sans engagement. Annulation sans frais jusqu'à 2 heures avant l'intervention.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderProfile;
