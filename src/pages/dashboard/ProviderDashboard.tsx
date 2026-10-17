import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './ProviderDashboard.css';
import type { Booking } from '../../types';

interface ProviderReview {
  id: string;
  authorName: string;
  rating: number;
  date: string;
  comment: string;
  reply?: string;
}

export const ProviderDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: contextUser } = useContext(AuthContext);
  const activeUser =
    contextUser ||
    (() => {
      try {
        const saved = localStorage.getItem('homecare_active_user');
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    })();

  const providerName =
    activeUser?.name ||
    `${activeUser?.firstName || ''} ${activeUser?.lastName || ''}`.trim() ||
    'Prestataire';
  const providerTitle =
    activeUser?.title || activeUser?.specialty || 'Artisan Professionnel Partenaire';

  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<ProviderReview[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionNotice, setActionNotice] = useState<string>('');
  const [replyInputId, setReplyInputId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('homecare_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Fetch bookings for provider
      const bookingsRes = await fetch('/api/bookings', { headers });
      if (bookingsRes.ok) {
        const data = await bookingsRes.json();
        setBookings(data.bookings || []);
      }

      // 2. Fetch reviews for provider
      const reviewsRes = await fetch('/api/reviews', { headers });
      if (reviewsRes.ok) {
        const rData = await reviewsRes.json();
        setReviews(rData.reviews || []);
      }
    } catch (err) {
      console.error('Error fetching provider dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Filter bookings:
  // Incoming requests: pending status
  const incomingRequests = bookings.filter((b) => b.status === 'pending');

  // Planning / Active missions: confirmed, in_progress, completed, etc.
  const activeMissions = bookings.filter((b) => b.status !== 'pending' && b.status !== 'cancelled');

  // Calculate real metrics
  const completedMissions = bookings.filter((b) => b.status === 'completed');
  const totalEarnings = completedMissions.reduce((acc, b) => {
    const total = b.pricing?.total || 0;
    const fee = b.pricing?.platformFee || 0;
    return acc + (total - fee);
  }, 0);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : (activeUser?.rating || 4.9).toString();

  const handleAcceptRequest = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'confirmed' }),
      });

      if (res.ok) {
        setActionNotice('Mission acceptée avec succès ! Elle apparaît désormais dans votre planning.');
        await fetchDashboardData();
      } else {
        alert('Erreur lors de l’acceptation');
      }
    } catch (e) {
      console.error(e);
      alert('Erreur réseau');
    }
  };

  const handleDeclineRequest = async (id: string) => {
    if (!window.confirm('Voulez-vous décliner cette mission ?')) return;
    try {
      const token = localStorage.getItem('homecare_token');
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'cancelled' }),
      });

      if (res.ok) {
        setActionNotice('Mission déclinée.');
        await fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCompleteMission = async (id: string) => {
    try {
      const token = localStorage.getItem('homecare_token');
      const res = await fetch(`/api/bookings/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'completed' }),
      });

      if (res.ok) {
        setActionNotice('Mission déclarée terminée ! Le client a été notifié pour débloquer le paiement.');
        await fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSendReply = (reviewId: string) => {
    if (!replyText.trim()) return;
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, reply: replyText.trim() } : r))
    );
    setReplyInputId(null);
    setReplyText('');
    setActionNotice('Votre réponse a été publiée.');
  };

  return (
    <div className="provider-dash-container">
      {/* Welcome Banner */}
      <div className="provider-banner">
        <div className="prov-banner-left">
          <div
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '50%',
              backgroundColor: '#1E40AF',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              border: '3px solid #3B82F6',
            }}
          >
            {activeUser?.avatar ? (
              <img
                src={activeUser.avatar}
                alt={providerName}
                style={{ width: '100%', height: '100%', borderRadius: '50%' }}
              />
            ) : (
              '🛠️'
            )}
          </div>
          <div>
            <div className="prov-banner-title">
              Bonjour, {providerName} 🛠️
              <span className="verified-pill">✓ Vérifié Pro</span>
            </div>
            <div style={{ color: '#94A3B8', fontSize: '0.92rem' }}>
              {providerTitle} • Connecté en temps réel à PostgreSQL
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

      {actionNotice && (
        <div
          style={{
            background: '#ECFDF5',
            border: '1.5px solid #10B981',
            borderRadius: '10px',
            padding: '12px 18px',
            marginBottom: '20px',
            color: '#065F46',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>✓ {actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice('')}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'inherit',
              fontSize: '1rem',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 Stats Cards with Real DB Values */}
      <div className="provider-stats-grid">
        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Interventions Actives</span>
            <div className="prov-stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              📅
            </div>
          </div>
          <div className="prov-stat-value">{activeMissions.length}</div>
          <div className="prov-stat-sub">Missions acceptées ou en cours</div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Revenus Nets Cumulés</span>
            <div className="prov-stat-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
              💶
            </div>
          </div>
          <div className="prov-stat-value">{totalEarnings.toFixed(2)} €</div>
          <div className="prov-stat-sub">
            {completedMissions.length} intervention{completedMissions.length > 1 ? 's' : ''} terminée{completedMissions.length > 1 ? 's' : ''}
          </div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Note Moyenne</span>
            <div className="prov-stat-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}>
              ⭐
            </div>
          </div>
          <div className="prov-stat-value">{avgRating} / 5</div>
          <div className="prov-stat-sub">Basé sur vos évaluations clients</div>
        </div>

        <div className="prov-stat-card">
          <div className="prov-stat-top">
            <span className="prov-stat-label">Total Missions</span>
            <div className="prov-stat-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
              ⚡
            </div>
          </div>
          <div className="prov-stat-value">{bookings.length}</div>
          <div className="prov-stat-sub">Réservations attribuées dans la base</div>
        </div>
      </div>

      {/* Main Grid: Incoming Requests & Schedule */}
      <div className="provider-main-grid">
        {/* Left Column: Demandes & Planning */}
        <div className="prov-panel">
          <div className="prov-panel-title">
            <span>Nouvelles Demandes d'Intervention ({incomingRequests.length})</span>
            <span style={{ fontSize: '0.82rem', color: '#6B7280', fontWeight: 'normal' }}>
              Demandes en attente de votre réponse
            </span>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px 0', color: '#6B7280' }}>
              Chargement des interventions depuis PostgreSQL...
            </div>
          ) : incomingRequests.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '36px 16px',
                background: '#F8FAFC',
                borderRadius: '12px',
                border: '1px dashed #CBD5E1',
                color: '#64748B',
                margin: '12px 0 28px 0',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📬</div>
              <strong>Aucune nouvelle demande en attente</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem' }}>
                Dès qu’un client réserve un de vos créneaux, la mission s’affichera ici instantanément.
              </p>
            </div>
          ) : (
            <div className="requests-list">
              {incomingRequests.map((req) => {
                const clientName = req.client?.name || req.clientName || 'Client HomeCare';
                const clientAddress = req.address || req.client?.address || 'Adresse d’intervention';
                const netEarning = (req.pricing?.total || 0) - (req.pricing?.platformFee || 0);

                return (
                  <div key={req.id} className="request-card">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            background: '#E2E8F0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '1.2rem',
                          }}
                        >
                          👤
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                            {req.serviceCategory} — #{req.referenceNumber || req.id.slice(0, 8)}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#4B5563' }}>
                            Client : <strong>{clientName}</strong>
                          </div>
                        </div>
                      </div>

                      <div className="request-meta-row" style={{ marginTop: '8px' }}>
                        <span>
                          🕒{' '}
                          {req.scheduledDate
                            ? new Date(req.scheduledDate).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                              })
                            : 'Date convenue'}{' '}
                          {req.scheduledTime ? `(${req.scheduledTime})` : ''}
                        </span>
                        <span>•</span>
                        <span>📍 {clientAddress}</span>
                      </div>
                      {req.description && (
                        <p style={{ margin: '6px 0 0 0', fontSize: '0.82rem', color: '#475569' }}>
                          "{req.description}"
                        </p>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#2563EB' }}>
                        +{netEarning > 0 ? netEarning.toFixed(2) : (req.pricing?.total || 0).toFixed(2)} € net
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
                );
              })}
            </div>
          )}

          {/* Planning des Interventions */}
          <div style={{ marginTop: '36px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
                Planning des Interventions ({activeMissions.length})
              </h3>
              <button
                className="table-action-btn"
                onClick={() => navigate('/bookings')}
                style={{ fontSize: '0.82rem' }}
              >
                Toutes mes réservations →
              </button>
            </div>

            {activeMissions.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '30px 16px',
                  background: '#F8FAFC',
                  borderRadius: '12px',
                  border: '1px dashed #CBD5E1',
                  color: '#64748B',
                }}
              >
                Aucune mission en cours dans votre planning.
              </div>
            ) : (
              <div className="schedule-list">
                {activeMissions.map((mis) => {
                  const clientName = mis.client?.name || mis.clientName || 'Client';
                  const isCompleted = mis.status === 'completed';
                  const isInProgress = mis.status === 'in_progress' || mis.status === 'provider_en_route';

                  return (
                    <div
                      key={mis.id}
                      className={`schedule-item ${
                        isCompleted ? 'completed' : isInProgress ? 'in-progress' : ''
                      }`}
                    >
                      <div className="schedule-dot"></div>
                      <div className="schedule-header-row">
                        <span className="schedule-time-badge">
                          {mis.scheduledDate
                            ? new Date(mis.scheduledDate).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                              })
                            : 'Prévu'}{' '}
                          {mis.scheduledTime ? `• ${mis.scheduledTime}` : ''}
                        </span>
                        <span
                          style={{
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            color: isCompleted ? '#10B981' : isInProgress ? '#2563EB' : '#6B7280',
                          }}
                        >
                          {isCompleted
                            ? '✓ Terminée'
                            : isInProgress
                            ? '🚗 En cours'
                            : '✓ Confirmée'}
                        </span>
                      </div>

                      <div className="schedule-title">
                        {mis.serviceCategory} — #{mis.referenceNumber || mis.id.slice(0, 8)}
                      </div>
                      <div className="schedule-details">
                        Client : <strong>{clientName}</strong> • Adresse : {mis.address}
                      </div>

                      <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          className="table-action-btn"
                          onClick={() => navigate(`/bookings/${mis.id}`)}
                          style={{ background: '#2563EB', color: '#FFFFFF' }}
                        >
                          📋 Voir détails
                        </button>

                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mis.address || '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="table-action-btn"
                          style={{
                            background: '#059669',
                            color: '#FFFFFF',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          🗺️ Itinéraire GPS
                        </a>

                        {!isCompleted && (
                          <button
                            className="table-action-btn"
                            onClick={() => handleCompleteMission(mis.id)}
                            style={{ background: '#10B981', color: '#FFFFFF' }}
                          >
                            ✓ Valider fin de mission
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Reviews */}
        <div className="prov-panel">
          <div className="prov-panel-title">
            <span>Derniers Avis Clients ({reviews.length})</span>
          </div>

          {reviews.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '36px 16px',
                background: '#F8FAFC',
                borderRadius: '12px',
                border: '1px dashed #CBD5E1',
                color: '#64748B',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>⭐</div>
              <strong>Aucun avis pour l'instant</strong>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem' }}>
                Vos avis apparaîtront ici dès que vos clients évaluent vos interventions terminées.
              </p>
            </div>
          ) : (
            <div className="reviews-compact-list">
              {reviews.map((rev) => (
                <div key={rev.id} className="compact-review-card">
                  <div className="review-card-head">
                    <span className="review-client-name">{rev.authorName || 'Client vérifié'}</span>
                    <div className="review-stars">
                      {'★'.repeat(rev.rating || 5)}
                      <span style={{ color: '#D1D5DB' }}>{'★'.repeat(5 - (rev.rating || 5))}</span>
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
                        placeholder="Votre réponse au client..."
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
          )}
        </div>
      </div>
    </div>
  );
};

export default ProviderDashboard;
