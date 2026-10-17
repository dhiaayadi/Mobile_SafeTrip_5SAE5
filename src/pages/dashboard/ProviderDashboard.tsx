import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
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
  const { user: authUser } = useContext(AuthContext);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [providerDetails, setProviderDetails] = useState<any>(null);

  const providerName =
    authUser?.name ||
    [authUser?.firstName, authUser?.lastName].filter(Boolean).join(' ') ||
    'Prestataire';

  const providerInitials =
    providerName
      .split(' ')
      .map((p) => p[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'PR';

  // Load provider details and provider-specific bookings
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [todayMissions, setTodayMissions] = useState<ScheduleMission[]>([]);
  const [reviews, setReviews] = useState<ProviderReview[]>([]);

  useEffect(() => {
    // 1. Fetch provider details
    if (authUser?.id) {
      fetch(`http://localhost:5000/api/providers/${authUser.id}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.provider) {
            setProviderDetails(data.provider);
          }
        })
        .catch(() => {});
    }

    // 2. Fetch bookings strictly for this provider
    const token = localStorage.getItem('homecare_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    fetch('http://localhost:5000/api/bookings', { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.bookings) {
          const list = data.bookings;

          // 1. Pending requests go to "Nouvelles Demandes d'Intervention" with Accept/Refuse buttons
          const incoming: IncomingRequest[] = list
            .filter((b: any) => b.status === 'pending')
            .map((b: any) => ({
              id: b.id,
              clientName: b.client?.name || b.clientName || 'Client HomeCare',
              clientAvatar: b.client?.avatarUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80',
              serviceTitle: b.serviceCategory || b.serviceTitle || 'Prestation demandée',
              dateTime: `${b.scheduledDate ? new Date(b.scheduledDate).toLocaleDateString('fr-FR') : 'Aujourd\'hui'} à ${b.scheduledTime || '10:00'}`,
              distance: '2,5 km',
              address: b.address || b.client?.address || 'Adresse client',
              estimatedEarnings: Number(b.total || b.pricing?.total || 50),
            }));
          setRequests(incoming);

          // 2. Confirmed & active missions go to "Planning des Interventions d'Aujourd'hui"
          const confirmed: ScheduleMission[] = list
            .filter((b: any) => b.status === 'confirmed' || b.status === 'in_progress' || b.status === 'completed')
            .map((b: any) => ({
              id: b.id,
              time: b.scheduledTime || (b.scheduledDate ? new Date(b.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00'),
              clientName: b.client?.name || b.clientName || 'Client HomeCare',
              serviceTitle: b.serviceCategory || b.serviceTitle || 'Prestation à domicile',
              address: b.address || b.client?.address || 'Adresse client',
              status: b.status === 'completed' ? 'completed' : b.status === 'in_progress' ? 'in_progress' : 'upcoming',
            }));
          setTodayMissions(confirmed);
        }
      })
      .catch(() => {});
  }, [authUser?.id]);

  const specialty = providerDetails?.specialty || authUser?.specialty || 'Prestations de service';
  const businessName = providerDetails?.businessName || authUser?.companyName || authUser?.businessName || '';
  const hourlyRate = Number(providerDetails?.hourlyRate || authUser?.hourlyRate || 50);
  const completedJobs = Number(providerDetails?.completedJobs ?? authUser?.completedJobs ?? 0);
  const rating = providerDetails?.rating ? Number(providerDetails.rating).toFixed(1) : '5.0';
  const reviewsCount = providerDetails?.reviewsCount ?? 0;

  const [replyInputId, setReplyInputId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  const handleAcceptRequest = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      await fetch(`http://localhost:5000/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'confirmed' }),
      });

      const acceptedReq = requests.find((r) => r.id === id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
      if (acceptedReq) {
        setTodayMissions((prev) => [
          ...prev,
          {
            id: acceptedReq.id,
            time: acceptedReq.dateTime,
            clientName: acceptedReq.clientName,
            serviceTitle: acceptedReq.serviceTitle,
            address: acceptedReq.address,
            status: 'upcoming',
          },
        ]);
      }
    } catch (e) {
      console.error('Erreur acceptation mission', e);
    }
  };

  const handleDeclineRequest = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      await fetch(`http://localhost:5000/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setRequests((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      console.error('Erreur refus mission', e);
    }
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
          {authUser?.avatarUrl ? (
            <img
              src={authUser.avatarUrl}
              alt={providerName}
              className="prov-banner-avatar"
            />
          ) : (
            <div
              className="prov-banner-avatar"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                color: '#FFFFFF',
                fontSize: '1.35rem',
                fontWeight: 700,
                borderRadius: '50%',
                width: '60px',
                height: '60px',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)',
              }}
            >
              {providerInitials}
            </div>
          )}
          <div>
            <div className="prov-banner-title">
              Bonjour, {providerName} 🔧
              <span className="verified-pill">✓ Vérifié Pro</span>
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.92rem' }}>
              {specialty} {businessName ? `• ${businessName}` : ''} • Taux horaire {hourlyRate} €/h • {completedJobs} missions réussies
            </div>
          </div>
        </div>

        {/* Availability Toggle */}
        <div className="availability-switch-card">
          <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>
            {isOnline ? '🟢 En ligne (Disponible)' : '⚪ Occupé / Hors ligne'}
          </span>
          <button
            className={`toggle-switch-btn ${!isOnline ? 'busy' : ''}`}
            onClick={() => setIsOnline(!isOnline)}
          >
            {isOnline ? 'Passer en pause' : 'Se rendre disponible'}
          </button>
        </div>
      </div>

      {/* KPI Stats Row */}
      <div className="prov-kpi-grid">
        <div className="prov-kpi-card">
          <div className="kpi-icon-row">
            <span className="kpi-label">AUJOURD'HUI</span>
            <span className="kpi-icon">📅</span>
          </div>
          <div className="kpi-val">{todayMissions.length}</div>
          <div className="kpi-sub">Interventions planifiées</div>
        </div>

        <div className="prov-kpi-card">
          <div className="kpi-icon-row">
            <span className="kpi-label">REVENUS ESTIMÉS</span>
            <span className="kpi-icon">💵</span>
          </div>
          <div className="kpi-val">{completedJobs * hourlyRate} €</div>
          <div className="kpi-sub highlight">↗ {completedJobs} interventions réalisées</div>
        </div>

        <div className="prov-kpi-card">
          <div className="kpi-icon-row">
            <span className="kpi-label">NOTE MOYENNE</span>
            <span className="kpi-icon">⭐</span>
          </div>
          <div className="kpi-val">{rating} / 5</div>
          <div className="kpi-sub">Basé sur {reviewsCount} avis vérifiés</div>
        </div>

        <div className="prov-kpi-card">
          <div className="kpi-icon-row">
            <span className="kpi-label">TAUX DE RÉPONSE</span>
            <span className="kpi-icon">⚡</span>
          </div>
          <div className="kpi-val">{providerDetails?.trustScore ? `${providerDetails.trustScore}%` : '100%'}</div>
          <div className="kpi-sub">Réponse moyenne &lt; 15 min</div>
        </div>
      </div>

      {/* Main Content: Left (Requests & Schedule) vs Right (Reviews) */}
      <div className="prov-main-grid">
        {/* Left: Requests + Schedule */}
        <div className="prov-panel">
          {/* Incoming Job Requests */}
          <div className="prov-panel-title">
            Nouvelles Demandes d'Intervention
            {requests.length > 0 && (
              <span className="badge-count-pill">{requests.length} en attente</span>
            )}
          </div>

          {requests.length === 0 ? (
            <div className="empty-requests-box" style={{ padding: '28px', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #E2E8F0' }}>
              <span style={{ fontSize: '1.8rem' }}>🎉</span>
              <p style={{ margin: '8px 0 0 0', color: '#64748B', fontWeight: 500 }}>
                Aucune nouvelle demande d'intervention en attente pour votre compte.
              </p>
            </div>
          ) : (
            <div className="requests-stack">
              {requests.map((req) => (
                <div key={req.id} className="req-card">
                  <div className="req-card-top">
                    <img src={req.clientAvatar} alt={req.clientName} className="req-avatar" />
                    <div>
                      <div className="req-client-name">{req.clientName}</div>
                      <div className="req-service-title">{req.serviceTitle}</div>
                      <div className="req-details-line">
                        📅 {req.dateTime} • 📍 {req.distance} ({req.address})
                      </div>
                    </div>
                  </div>

                  <div className="req-card-bottom">
                    <div className="req-earnings">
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

            {todayMissions.length === 0 ? (
              <div className="empty-requests-box" style={{ padding: '28px', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #E2E8F0' }}>
                <span style={{ fontSize: '1.8rem' }}>📅</span>
                <p style={{ margin: '8px 0 0 0', color: '#64748B', fontWeight: 500 }}>
                  Aucune intervention planifiée pour aujourd'hui sur votre profil.
                </p>
              </div>
            ) : (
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
                    <div style={{ marginTop: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        className="table-action-btn"
                        style={{ background: '#2563EB', color: '#FFFFFF', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => navigate('/chat/1')}
                      >
                        💬 Messagerie avec le client
                      </button>
                      <button
                        className="table-action-btn"
                        style={{ background: '#0891B2', color: '#FFFFFF', border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => navigate('/tracking/1')}
                      >
                        📍 Suivi GPS & Trajet
                      </button>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mis.address)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="table-action-btn"
                        style={{ background: '#059669', color: '#FFFFFF', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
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
          )}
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
                    {'⭐'.repeat(rev.rating)}
                    <span style={{ color: '#D1D5DB' }}>{'⭐'.repeat(5 - rev.rating)}</span>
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
