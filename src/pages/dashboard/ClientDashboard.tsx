import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './ClientDashboard.css';

export const ClientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: contextUser } = useContext(AuthContext);

  const activeUser = contextUser || (() => {
    try {
      const saved = localStorage.getItem('homecare_active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })();

  const displayName = activeUser?.name || `${activeUser?.firstName || ''} ${activeUser?.lastName || ''}`.trim() || 'Client';

  const [activeBookings, setActiveBookings] = useState<any[]>([]);
  const [loadingBookings, setLoadingBookings] = useState<boolean>(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const token = localStorage.getItem('homecare_token');
        const res = await fetch('/api/bookings', {
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        if (res.ok) {
          const data = await res.json();
          if (data.bookings) {
            setActiveBookings(data.bookings);
          }
        }
      } catch (err) {
        console.error('Erreur chargement réservations:', err);
      } finally {
        setLoadingBookings(false);
      }
    };
    fetchBookings();
  }, []);

  const recentActivities = activeBookings.length > 0
    ? activeBookings.slice(0, 4).map((b) => ({
        time: b.createdAt
          ? new Date(b.createdAt).toLocaleDateString('fr-FR', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Récemment',
        desc: `Intervention ${b.serviceCategory || ''} (#${b.referenceNumber || b.id.slice(0, 8)}) - Statut: ${
          b.status === 'completed'
            ? 'Terminée'
            : b.status === 'in_progress'
            ? 'En cours'
            : b.status === 'confirmed'
            ? 'Confirmée'
            : 'En attente'
        }`,
      }))
    : [
        {
          time: 'Aujourd’hui',
          desc: 'Bienvenue sur HomeCare ! Vos réservations et mises à jour apparaîtront ici.',
        },
      ];

  const recommendedCategories = [
    {
      icon: '🔧',
      name: 'Plomberie & Chauffage',
      desc: 'Dépannage d’urgence, fuites, robinetterie, chauffe-eau.',
    },
    {
      icon: '🧹',
      name: 'Ménage & Entretien',
      desc: 'Ménage à domicile, repassage, nettoyage vitres.',
    },
    {
      icon: '⚡',
      name: 'Électricité & Tableau',
      desc: 'Mise aux normes, prises, luminaires, diagnostic panne.',
    },
    {
      icon: '🌿',
      name: 'Jardinage & Espaces Verts',
      desc: 'Tonte de gazon, taille de haies, entretien régulier.',
    },
  ];

  const todayFormatted = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="client-dash-container">
      {/* Welcome Banner */}
      <div className="client-welcome-banner">
        <div>
          <h1 className="banner-title">Bonjour, {displayName} 👋</h1>
          <p className="banner-subtitle">
            {todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1)} • {activeBookings.length === 0 ? 'Aucune intervention prévue' : `${activeBookings.length} intervention(s) dans votre compte`}
          </p>
        </div>
        <div className="banner-right-badge">
          <span>🛡️</span>
          <span>Compte Protégé & Garantie Décennale Active</span>
        </div>
      </div>

      {/* Quick Action Tiles */}
      <div className="client-quick-actions">
        <div
          className="quick-action-tile"
          onClick={() => navigate('/booking/new')}
        >
          <div className="action-tile-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            ➕
          </div>
          <div>
            <div className="action-tile-title">Nouvelle Demande</div>
            <div className="action-tile-desc">Trouver un artisan qualifié</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/bookings')}
        >
          <div className="action-tile-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
            📅
          </div>
          <div>
            <div className="action-tile-title">Mes Réservations</div>
            <div className="action-tile-desc">{activeBookings.length} mission(s) au total</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/chat/HC-2026-8942')}
        >
          <div className="action-tile-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}>
            💬
          </div>
          <div>
            <div className="action-tile-title">Messages</div>
            <div className="action-tile-desc">Messagerie instantanée</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/profile')}
        >
          <div className="action-tile-icon" style={{ background: '#F3F4F6', color: '#4B5563' }}>
            👤
          </div>
          <div>
            <div className="action-tile-title">Mon Profil</div>
            <div className="action-tile-desc">Moyens de paiement & adresses</div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="client-main-grid">
        {/* Left: Active Bookings */}
        <div className="client-section-card">
          <div className="section-head-row">
            <h2>Mes Réservations Réelles</h2>
            <button
              className="link-all-btn"
              onClick={() => navigate('/bookings')}
            >
              Voir tout ({activeBookings.length}) →
            </button>
          </div>

          <div className="active-bookings-list">
            {loadingBookings ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                Chargement des réservations depuis la base de données...
              </div>
            ) : activeBookings.length === 0 ? (
              <div style={{ padding: '32px 20px', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px' }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📋</div>
                <div style={{ fontWeight: 600, color: '#1E293B', marginBottom: '6px' }}>
                  Aucune réservation pour le moment
                </div>
                <p style={{ fontSize: '0.88rem', color: '#64748B', marginBottom: '16px' }}>
                  Créez votre première demande d'intervention pour la voir s'enregistrer dans PostgreSQL !
                </p>
                <button
                  type="button"
                  className="rec-book-btn"
                  onClick={() => navigate('/booking/new')}
                >
                  ➕ Créer une nouvelle demande
                </button>
              </div>
            ) : (
              activeBookings.map((b) => {
                const provName = b.provider?.name || b.providerName || 'Prestataire attribué';
                const provAvatar = b.provider?.avatarUrl || b.providerAvatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80';
                const title = b.serviceCategory ? `${b.serviceIcon || '🔧'} ${b.serviceCategory}` : b.serviceTitle || 'Intervention';
                const ref = b.referenceNumber || b.reference_number || b.id;
                const dateStr = b.scheduledDate || b.date || 'Date à convenir';
                const timeStr = b.scheduledTime || b.time || '';

                return (
                  <div key={b.id || ref} className="booking-item-card">
                    <div className="booking-main-info">
                      <img src={provAvatar} alt={provName} className="booking-prov-img" />
                      <div>
                        <div className="booking-item-title">{title} - <span style={{ fontSize: '0.82rem', color: '#64748B' }}>{ref}</span></div>
                        <div className="booking-item-sub">
                          Avec <strong>{provName}</strong> {dateStr && `• ${dateStr} ${timeStr ? `à ${timeStr}` : ''}`}
                        </div>
                        <div style={{ marginTop: '6px' }}>
                          <span
                            style={{
                              background: b.status === 'confirmed' ? '#ECFDF5' : b.status === 'in_progress' ? '#FEF3C7' : '#EFF6FF',
                              color: b.status === 'confirmed' ? '#047857' : b.status === 'in_progress' ? '#92400E' : '#2563EB',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: '9999px',
                            }}
                          >
                            {b.status === 'confirmed' ? '✓ Confirmée' : b.status === 'pending' ? '⏳ En attente' : b.status === 'in_progress' ? '⚡ En cours' : b.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="booking-cta-box">
                      <button
                        className="btn-track-booking"
                        onClick={() => navigate(`/bookings/${b.id || ref}`)}
                      >
                        Détails
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Activity Timeline */}
        <div className="client-section-card">
          <div className="section-head-row">
            <h2>Activité Récente</h2>
          </div>

          <div className="client-activity-list">
            {recentActivities.map((act, idx) => (
              <div key={idx} className="activity-node">
                <div className="activity-dot"></div>
                <div className="activity-time">{act.time}</div>
                <div className="activity-desc">{act.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Services Section */}
      <div className="client-section-card">
        <div className="section-head-row">
          <h2>Services Recommandés près de chez vous</h2>
          <button
            className="link-all-btn"
            onClick={() => navigate('/booking/new')}
          >
            Tous les services →
          </button>
        </div>

        <div className="recommended-categories-grid">
          {recommendedCategories.map((cat, i) => (
            <div key={i} className="rec-category-card">
              <div className="rec-cat-icon">{cat.icon}</div>
              <div className="rec-cat-title">{cat.name}</div>
              <div className="rec-cat-desc">{cat.desc}</div>
              <button
                className="rec-book-btn"
                onClick={() => navigate('/booking/new')}
              >
                Réserver un pro
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ClientDashboard;
