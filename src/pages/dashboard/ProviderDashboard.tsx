import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { BioAssistantModal } from '../../components/ai/BioAssistantModal';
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
  const [isBioModalOpen, setIsBioModalOpen] = useState<boolean>(false);
  const [bioSuccessAlert, setBioSuccessAlert] = useState<boolean>(false);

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

  const [planningFilter, setPlanningFilter] = useState<'all' | 'in_progress' | 'completed'>('all');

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

          // 2. Confirmed & active missions go to "Planning des Interventions"
          const confirmed: ScheduleMission[] = list
            .filter((b: any) => ['confirmed', 'provider_en_route', 'provider_arrived', 'in_progress', 'completed'].includes(b.status))
            .map((b: any) => ({
              id: b.id,
              time: b.scheduledTime || (b.scheduledDate ? new Date(b.scheduledDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '10:00'),
              clientName: b.client?.name || b.clientName || 'Client HomeCare',
              serviceTitle: b.serviceCategory || b.serviceTitle || 'Prestation à domicile',
              address: b.address || b.client?.address || 'Adresse client',
              status: b.status === 'completed' ? 'completed' : ['in_progress', 'provider_en_route', 'provider_arrived'].includes(b.status) ? 'in_progress' : 'upcoming',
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

  const handleStartMission = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      await fetch(`http://localhost:5000/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'in_progress' }),
      });
      setTodayMissions((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: 'in_progress' as const } : m))
      );
    } catch (e) {
      console.error('Erreur démarrage mission', e);
    }
  };

  const handleCompleteMission = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      await fetch(`http://localhost:5000/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'completed' }),
      });
      setTodayMissions((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: 'completed' as const } : m))
      );
      alert('Mission déclarée comme terminée avec succès !');
    } catch (e) {
      console.error('Erreur fin mission', e);
    }
  };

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

      {/* Module 1B — Bio Assistant Quick Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)',
        border: '1.5px solid #a7f3d0',
        borderRadius: '16px',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 2px 10px rgba(5, 150, 105, 0.08)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{
            fontSize: '1.8rem',
            background: '#ffffff',
            width: '48px',
            height: '48px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
          }}>✨</div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: '#065f46', fontSize: '1rem' }}>
                Module 1B — Assistant de bio de profil (IA Gemini)
              </span>
              <span style={{
                background: '#059669',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.15rem 0.5rem',
                borderRadius: '999px'
              }}>Actif</span>
            </div>
            <div style={{ color: '#047857', fontSize: '0.85rem', marginTop: '0.2rem' }}>
              Rédigez une présentation valorisante sur mesure pour attirer plus de clients sur HomeCare.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {bioSuccessAlert && (
            <span style={{ color: '#15803d', fontSize: '0.85rem', fontWeight: 600 }}>
              ✅ Bio mise à jour !
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsBioModalOpen(true)}
            style={{
              background: '#059669',
              color: '#ffffff',
              border: 'none',
              padding: '0.65rem 1.25rem',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
              transition: 'all 0.2s'
            }}
          >
            <span>✨</span>
            <span>Rédiger ou comparer ma bio</span>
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

          {/* Schedule Timeline */}
          <div style={{ marginTop: '36px' }}>
            <div className="planning-header-row">
              <h3 className="planning-title">
                <span>📅</span> Planning des Interventions
              </h3>
              <div className="planning-filters">
                <button
                  type="button"
                  className={`planning-filter-btn ${planningFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setPlanningFilter('all')}
                >
                  Toutes ({todayMissions.length})
                </button>
                <button
                  type="button"
                  className={`planning-filter-btn ${planningFilter === 'in_progress' ? 'active' : ''}`}
                  onClick={() => setPlanningFilter('in_progress')}
                >
                  En cours ({todayMissions.filter((m) => m.status === 'in_progress').length})
                </button>
                <button
                  type="button"
                  className={`planning-filter-btn ${planningFilter === 'completed' ? 'active' : ''}`}
                  onClick={() => setPlanningFilter('completed')}
                >
                  Terminées ({todayMissions.filter((m) => m.status === 'completed').length})
                </button>
              </div>
            </div>

            {todayMissions.filter((m) => {
              if (planningFilter === 'in_progress') return m.status === 'in_progress';
              if (planningFilter === 'completed') return m.status === 'completed';
              return true;
            }).length === 0 ? (
              <div className="empty-requests-box">
                <span style={{ fontSize: '1.8rem' }}>📅</span>
                <p style={{ margin: '8px 0 0 0', color: '#64748B', fontWeight: 500 }}>
                  Aucune intervention correspondante dans votre planning.
                </p>
              </div>
            ) : (
              <div className="schedule-list">
                {todayMissions
                  .filter((m) => {
                    if (planningFilter === 'in_progress') return m.status === 'in_progress';
                    if (planningFilter === 'completed') return m.status === 'completed';
                    return true;
                  })
                  .map((mis) => (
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
                      <div className="schedule-card-body">
                        <div className="schedule-header-row">
                          <span className="schedule-time-badge">⏰ {mis.time}</span>
                          <span
                            className={`schedule-status-badge ${
                              mis.status === 'completed'
                                ? 'completed'
                                : mis.status === 'in_progress'
                                ? 'in-progress'
                                : 'upcoming'
                            }`}
                          >
                            {mis.status === 'completed'
                              ? '✓ Terminée'
                              : mis.status === 'in_progress'
                              ? '🚗 En cours'
                              : '⏳ À venir'}
                          </span>
                        </div>

                        <div className="schedule-title">{mis.serviceTitle}</div>
                        <div className="schedule-details">
                          <div>👤 Client : <strong>{mis.clientName}</strong></div>
                          <div>📍 Adresse : {mis.address}</div>
                        </div>

                        <div className="schedule-action-bar">
                          {mis.status === 'upcoming' && (
                            <button
                              type="button"
                              className="btn-sched-action btn-sched-start"
                              onClick={() => handleStartMission(mis.id)}
                            >
                              🚗 Démarrer / En route
                            </button>
                          )}

                          {mis.status === 'in_progress' && (
                            <button
                              type="button"
                              className="btn-sched-action btn-sched-complete"
                              onClick={() => handleCompleteMission(mis.id)}
                            >
                              ✅ Valider la fin
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-sched-action btn-sched-chat"
                            onClick={() => navigate(`/chat/${mis.id}`)}
                          >
                            💬 Contacter
                          </button>

                          <button
                            type="button"
                            className="btn-sched-action btn-sched-gps"
                            onClick={() => navigate(`/tracking/${mis.id}`)}
                          >
                            📍 Suivi GPS
                          </button>

                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mis.address)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-sched-action btn-sched-map"
                          >
                            🗺️ Itinéraire
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            <div style={{ marginTop: '20px', textAlign: 'center' }}>
              <button
                type="button"
                className="btn-sched-action btn-sched-map"
                style={{ padding: '9px 18px', fontWeight: 600, fontSize: '0.88rem' }}
                onClick={() => navigate('/bookings')}
              >
                📅 Voir le planning complet et historique ➔
              </button>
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

      {/* Module 1B : Modal Assistant Bio IA */}
      <BioAssistantModal
        isOpen={isBioModalOpen}
        onClose={() => setIsBioModalOpen(false)}
        initialData={{
          job: providerDetails?.specialty ? `Artisan Professionnel (${providerDetails.specialty})` : 'Prestataire Multi-services HomeCare',
          experience: '5 ans d\'expérience professionnelle',
          specialties: providerDetails?.specialties || (providerDetails?.specialty ? [providerDetails.specialty] : ['Interventions à domicile', 'Maintenance']),
          zone: providerDetails?.location?.city ? `Secteur ${providerDetails.location.city}` : 'Zone d\'intervention locale',
          currentBio: providerDetails?.bio || 'Prestataire qualifié et réactif disponible pour toutes vos interventions à domicile.'
        }}
        onApplyBio={(newBio, headline) => {
          setBioSuccessAlert(true);
          setTimeout(() => setBioSuccessAlert(false), 5000);

          const pid = authUser?.id || 'current';
          try {
            localStorage.setItem(`hc_bio_${pid}`, newBio);
            if (headline) localStorage.setItem(`hc_title_${pid}`, headline);
          } catch {}

          try {
            const token = localStorage.getItem('homecare_token');
            fetch(`http://localhost:5000/api/providers/${pid}/bio`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
              },
              body: JSON.stringify({ bio: newBio, title: headline })
            }).catch(() => {});
          } catch {}
        }}
      />
    </div>
  );
};

export default ProviderDashboard;
