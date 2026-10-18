import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './ClientDashboard.css';

export const ClientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);

  // Recuperation dynamique de l'utilisateur connecte
  let savedUser: any = null;
  try {
    const raw = localStorage.getItem('homecare_active_user') || localStorage.getItem('homecare_user');
    if (raw) savedUser = JSON.parse(raw);
  } catch {}

  const activeUser = currentUser || savedUser;

  // Calcul du nom complet (ex: Eya Hermi)
  const clientName =
    activeUser?.name ||
    [activeUser?.firstName, activeUser?.lastName].filter(Boolean).join(' ') ||
    activeUser?.email?.split('@')[0] ||
    'Client';

  const user = {
    name: clientName,
    email: activeUser?.email || 'client@homecare.com',
    avatar: activeUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
    unreadMessages: 2,
  };

  const activeBookings: any[] = [
    {
      id: 'HC-2026-8942',
      serviceTitle: "Reparation de fuite d'eau cuisine",
      category: 'Plomberie',
      clientId: 'client-101',
      clientName: user.name,
      clientAvatar: user.avatar,
      clientPhone: '+216 98 123 456',
      providerId: 'prov-201',
      providerName: 'Mohamed Trabelsi',
      providerAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80',
      providerPhone: '+216 22 789 012',
      providerSpecialty: 'Plombier Chauffagiste',
      date: "Aujourd'hui",
      time: '14:30',
      address: 'Avenue Habib Bourguiba, Tunis',
      status: 'provider_en_route',
      amount: 85.0,
      commission: 8.5,
      total: 93.5,
      durationHours: 1.5,
    },
    {
      id: 'HC-2026-8950',
      serviceTitle: 'Tonte de pelouse & taille haies',
      category: 'Jardinage',
      clientId: 'client-101',
      clientName: user.name,
      clientAvatar: user.avatar,
      clientPhone: '+216 98 123 456',
      providerId: 'prov-204',
      providerName: 'Julien Lefebvre',
      providerAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      providerPhone: '+216 98 44 77 88',
      providerSpecialty: 'Jardinier Paysagiste',
      date: 'Samedi 18 Octobre',
      time: '10:00',
      address: 'Ennasr 2, Ariana',
      status: 'confirmed',
      amount: 75.0,
      commission: 7.5,
      total: 82.5,
      durationHours: 2.0,
    },
  ];

  const recentActivities = [
    {
      time: 'Il y a 15 min',
      desc: 'Mohamed Trabelsi a pris la route vers votre domicile.',
    },
    {
      time: 'Il y a 45 min',
      desc: 'Paiement securise de 93,50 DT place sous sequestre.',
    },
    {
      time: 'Hier a 18:20',
      desc: 'Avis 5 etoiles publie pour Sophie Laurent (Menage).',
    },
    {
      time: '12 Octobre',
      desc: 'Facture #F-2026-088 disponible en telechargement.',
    },
  ];

  const recommendedCategories = [
    {
      icon: '🔧',
      name: 'Plomberie & Chauffage',
      desc: "Depannage d'urgence, fuites, robinetterie, chauffe-eau.",
    },
    {
      icon: '🧹',
      name: 'Menage & Entretien',
      desc: 'Menage a domicile, repassage, nettoyage vitres.',
    },
    {
      icon: '⚡',
      name: 'Electricite & Tableau',
      desc: 'Mise aux normes, prises, luminaires, diagnostic panne.',
    },
    {
      icon: '🌿',
      name: 'Jardinage & Espaces Verts',
      desc: 'Tonte de gazon, taille de haies, entretien regulier.',
    },
  ];

  return (
    <div className="client-dash-container">
      {/* Welcome Banner */}
      <div className="client-welcome-banner">
        <div>
          <h1 className="banner-title">Bonjour, {clientName} 👋</h1>
          <p className="banner-subtitle">
            Aujourd'hui • Vous avez 1 intervention prevue aujourd'hui
          </p>
        </div>
        <div className="banner-right-badge">
          <span>🛡️</span>
          <span>Compte Protege & Garantie Decennale Active</span>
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
            <div className="action-tile-desc">Trouver un artisan qualifie</div>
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
            <div className="action-tile-title">Mes Reservations</div>
            <div className="action-tile-desc">2 missions programmees</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/chat/1')}
        >
          {user.unreadMessages > 0 && (
            <span className="action-tile-badge">{user.unreadMessages}</span>
          )}
          <div className="action-tile-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}>
            💬
          </div>
          <div>
            <div className="action-tile-title">Messages</div>
            <div className="action-tile-desc">2 nouveaux messages</div>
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
            <h2>Mes Reservations en Cours</h2>
            <button
              className="link-all-btn"
              onClick={() => navigate('/bookings')}
            >
              Historique →
            </button>
          </div>

          <div className="active-bookings-list">
            {activeBookings.map((b) => (
              <div key={b.id} className="booking-item-card">
                <div className="booking-main-info">
                  <img src={b.providerAvatar} alt={b.providerName} className="booking-prov-img" />
                  <div>
                    <div className="booking-item-title">{b.serviceTitle}</div>
                    <div className="booking-item-sub">
                      Avec <strong>{b.providerName}</strong> • {b.date} a {b.time}
                    </div>
                    <div style={{ marginTop: '6px' }}>
                      <span
                        style={{
                          background: b.status === 'provider_en_route' ? '#FEF3C7' : '#EFF6FF',
                          color: b.status === 'provider_en_route' ? '#92400E' : '#2563EB',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '9999px',
                        }}
                      >
                        {b.status === 'provider_en_route'
                          ? '🚗 En route (12 min)'
                          : '✅ Reservation confirmee'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="booking-cta-box">
                  <button
                    className="btn-track-booking"
                    onClick={() => navigate('/tracking/1')}
                  >
                    📍 Suivre en direct
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Activity Timeline */}
        <div className="client-section-card">
          <div className="section-head-row">
            <h2>Activite Recente</h2>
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
          <h2>Services Recommandes pres de chez vous</h2>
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
                Reserver
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};