import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ProviderDashboard.css';

interface IncomingRequest {
  id: string;
  clientName: string;
  clientAvatar: string;
  serviceTitle: string;
  dateTime: string;
  distance: string;
  address: string;
  estimatedEarnings: number;
}

interface ScheduleMission {
  id: string;
  time: string;
  clientName: string;
  serviceTitle: string;
  address: string;
  status: 'completed' | 'in_progress' | 'upcoming';
}

interface ProviderReview {
  id: string;
  clientName: string;
  rating: number;
  date: string;
  comment: string;
  reply?: string;
}

export const ProviderDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [isOnline, setIsOnline] = useState<boolean>(true);

  // Incoming requests
  const [requests, setRequests] = useState<IncomingRequest[]>([
    {
      id: 'req-1',
      clientName: 'Nathalie Gomez',
      clientAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80',
      serviceTitle: 'Remplacement mitigeur de douche',
      dateTime: 'Demain à 09:30',
      distance: '2,1 km',
      address: '28 Rue de la Paix, Paris',
      estimatedEarnings: 95.0,
    },
    {
      id: 'req-2',
      clientName: 'Sébastien Brun',
      clientAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=120&q=80',
      serviceTitle: 'Débouchage canalisation évier',
      dateTime: 'Demain à 14:00',
      distance: '4,5 km',
      address: '15 Boulevard Haussmann, Paris',
      estimatedEarnings: 110.0,
    },
  ]);

  // Today's schedule
  const [todayMissions, setTodayMissions] = useState<ScheduleMission[]>([
    {
      id: 'mis-1',
      time: '09:00 - 10:30',
      clientName: 'Éric Caron',
      serviceTitle: 'Entretien chaudière gaz annuelle',
      address: '5 Rue Lafayette, Paris',
      status: 'completed',
    },
    {
      id: 'mis-2',
      time: '14:30 - 16:00',
      clientName: 'Thomas Martin',
      serviceTitle: 'Réparation de fuite d’eau cuisine',
      address: '142 Avenue des Champs-Élysées, Paris',
      status: 'in_progress',
    },
    {
      id: 'mis-3',
      time: '17:00 - 18:30',
      clientName: 'Isabelle Moreau',
      serviceTitle: 'Remplacement mécanisme WC suspendu',
      address: '88 Rue de Rivoli, Paris',
      status: 'upcoming',
    },
  ]);

  // Reviews
  const [reviews, setReviews] = useState<ProviderReview[]>([
    {
      id: 'rev-1',
      clientName: 'Thomas Martin',
      rating: 5,
      date: 'Hier',
      comment: 'Arrivé parfaitement à l’heure, travail soigné et chantier laissé très propre.',
    },
    {
      id: 'rev-2',
      clientName: 'Claire V.',
      rating: 5,
      date: 'Il y a 3 jours',
      comment: 'Très bon artisan, diagnostic rapide et explications claires. Je recommande vivement !',
      reply: 'Merci beaucoup Claire pour votre confiance !',
    },
  ]);

  const [replyInputId, setReplyInputId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  const handleAcceptRequest = (id: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
    navigate('/provider/dashboard');
  };

  const handleDeclineRequest = (id: string) => {
    setRequests((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSendReply = (reviewId: string) => {
    if (!replyText.trim()) return;
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, reply: replyText.trim() } : r))
    );
    setReplyInputId(null);
    setReplyText('');
  };

  return (
    <div className="provider-dash-container">
      {/* Welcome Banner */}
      <div className="provider-banner">
        <div className="prov-banner-left">
          <img
            src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
            alt="Marc Dupont"
            className="prov-banner-avatar"
          />
          <div>
            <div className="prov-banner-title">
              Bonjour, Marc Dupont 🛠️
              <span className="verified-pill">✓ Vérifié Pro</span>
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.92rem' }}>
              Plomberie & Chauffage • Taux horaire 55 €/h • 142 missions réussies
            </div>
          </div>
        </div>

        {/* Availability Toggle */}
        <div className="availability-switch-card">
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            {isOnline ? '🟢 En ligne (Disponible)' : '🔴 Occupé / Hors ligne'}
          </span>
          <button
            className={`toggle-switch-btn ${!isOnline ? 'busy' : ''}`}
            onClick={() => setIsOnline(!isOnline)}
          >
            {isOnline ? 'Passer en pause' : 'Se rendre disponible'}
          </button>
        </div>
      </div>

      {/* 4 Stats Cards */}
      <div className="provider-stats-grid">
        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Aujourd'hui</span>
            <div className="prov-stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              📅
            </div>
          </div>
          <div className="prov-stat-value">3</div>
          <div className="prov-stat-sub">Interventions planifiées</div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Revenus du Mois</span>
            <div className="prov-stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
              💶
            </div>
          </div>
          <div className="prov-stat-value">3 450 €</div>
          <div className="prov-stat-sub">↗ +18% vs mois dernier</div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Note Moyenne</span>
            <div className="prov-stat-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}>
              ⭐
            </div>
          </div>
          <div className="prov-stat-value">4.9 / 5</div>
          <div className="prov-stat-sub">Basé sur 124 avis vérifiés</div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Taux de Réponse</span>
            <div className="prov-stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              ⚡
            </div>
          </div>
          <div className="prov-stat-value">98%</div>
          <div className="prov-stat-sub">Réponse moyenne en 7 min</div>
        </div>
      </div>

      {/* Main Grid: Incoming Requests & Schedule */}
      <div className="provider-main-grid">
        {/* Left: Incoming Requests */}
        <div className="prov-panel">
          <div className="prov-panel-title">
            <span>Nouvelles Demandes d'Intervention ({requests.length})</span>
            <span style={{ fontSize: '0.82rem', color: '#6B7280', fontWeight: 'normal' }}>
              Temps restant pour accepter : ~15 min
            </span>
          </div>

          {requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 0', color: '#6B7280' }}>
              Aucune nouvelle demande pour le moment. Vous serez notifié dès qu’un client réserve un
              créneau.
            </div>
          ) : (
            <div className="requests-list">
              {requests.map((req) => (
                <div key={req.id} className="request-card">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={req.clientAvatar}
                        alt={req.clientName}
                        style={{ width: '38px', height: '38px', borderRadius: '50%' }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                          {req.serviceTitle}
                        </div>
                        <div style={{ fontSize: '0.82rem', color: '#4B5563' }}>
                          Client : <strong>{req.clientName}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="request-meta-row">
                      <span>🕒 {req.dateTime}</span>
                      <span>•</span>
                      <span>📍 {req.distance} ({req.address})</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#2563EB' }}>
                      +{req.estimatedEarnings.toFixed(2)} € net
                    </div>
                    <div className="request-actions">
                      <button
                        className="btn-decline-req"
                        onClick={() => handleDeclineRequest(req.id)}
                      >
                        Refuser
                      </button>
                      <button
                        className="btn-accept-req"
                        onClick={() => handleAcceptRequest(req.id)}
                      >
                        Accepter la mission
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Today's Schedule Timeline */}
          <div style={{ marginTop: '36px' }}>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '1.15rem' }}>
              Planning des Interventions d'Aujourd'hui
            </h3>

            <div className="schedule-list">
              {todayMissions.map((mis) => (
                <div
                  key={mis.id}
                  className={`schedule-item ${
                    mis.status === 'completed'
                      ? 'completed'
                      : mis.status === 'in_progress'
                      ? 'in-progress'
                      : ''
                  }`}
                >
                  <div className="schedule-dot"></div>
                  <div className="schedule-header-row">
                    <span className="schedule-time-badge">{mis.time}</span>
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        color:
                          mis.status === 'completed'
                            ? '#10B981'
                            : mis.status === 'in_progress'
                            ? '#2563EB'
                            : '#6B7280',
                      }}
                    >
                      {mis.status === 'completed'
                        ? '✓ Terminée'
                        : mis.status === 'in_progress'
                        ? '🚗 En cours'
                        : 'À venir'}
                    </span>
                  </div>

                  <div className="schedule-title">{mis.serviceTitle}</div>
                  <div className="schedule-details">
                    Client : <strong>{mis.clientName}</strong> • Adresse : {mis.address}
                  </div>

                  {mis.status === 'in_progress' && (
                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mis.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="table-action-btn"
                        style={{ background: '#059669', color: '#FFFFFF', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        🗺️ Itinéraire GPS
                      </a>
                      <button
                        className="table-action-btn"
                        onClick={() => {
                          setTodayMissions((prev) =>
                            prev.map((m) =>
                              m.id === mis.id ? { ...m, status: 'completed' as const } : m
                            )
                          );
                          alert('Mission déclarée comme achevée');
                        }}
                      >
                        Valider la fin de mission
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Reviews & Reputation */}
        <div className="prov-panel">
          <div className="prov-panel-title">Derniers Avis Clients</div>

          <div className="reviews-compact-list">
            {reviews.map((rev) => (
              <div key={rev.id} className="compact-review-card">
                <div className="review-card-head">
                  <span className="review-client-name">{rev.clientName}</span>
                  <div className="review-stars">
                    {'★'.repeat(rev.rating)}
                    <span style={{ color: '#D1D5DB' }}>{'★'.repeat(5 - rev.rating)}</span>
                  </div>
                </div>

                <div className="review-card-comment">"{rev.comment}"</div>

                {rev.reply ? (
                  <div
                    style={{
                      background: '#F3F4F6',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '0.8rem',
                      color: '#374151',
                    }}
                  >
                    <strong>Votre réponse :</strong> {rev.reply}
                  </div>
                ) : replyInputId === rev.id ? (
                  <div style={{ marginTop: '8px' }}>
                    <textarea
                      placeholder="Votre réponse bienveillante au client..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #D1D5DB',
                        fontSize: '0.82rem',
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', justifyContent: 'flex-end' }}>
                      <button
                        className="table-action-btn"
                        onClick={() => setReplyInputId(null)}
                      >
                        Annuler
                      </button>
                      <button
                        className="table-action-btn"
                        style={{ background: '#2563EB', color: '#FFFFFF' }}
                        onClick={() => handleSendReply(rev.id)}
                      >
                        Envoyer
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="btn-reply-review"
                    onClick={() => {
                      setReplyInputId(rev.id);
                      setReplyText('');
                    }}
                  >
                    💬 Répondre à cet avis
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboard;
