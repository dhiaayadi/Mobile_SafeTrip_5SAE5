import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../../App';
import './BookingDetails.css';
import type { Booking, BookingStatus } from '../../types';

export const BookingDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const isProvider = user?.role === 'prestataire';

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'provider'; text: string; time: string }[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [actionNotice, setActionNotice] = useState<string>('');

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('homecare_token');
        const bookingId = id || 'latest';

        let url = `/api/bookings/${bookingId}`;
        if (bookingId === 'latest') {
          const resList = await fetch('/api/bookings?limit=1', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (resList.ok) {
            const listData = await resList.json();
            if (listData.bookings && listData.bookings.length > 0) {
              url = `/api/bookings/${listData.bookings[0].id}`;
            } else {
              setError('Aucune intervention trouvée dans votre historique.');
              setLoading(false);
              return;
            }
          }
        }

        const res = await fetch(url, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!res.ok) {
          throw new Error('Intervention non trouvée ou accès refusé');
        }

        const data = await res.json();
        const b = data.booking;

        // Ensure timeline exists
        if (!b.timeline || b.timeline.length === 0) {
          const isCompleted = b.status === 'completed';
          const isInProgress = b.status === 'in_progress';
          const isConfirmed = b.status === 'confirmed' || isInProgress || isCompleted;
          b.timeline = [
            {
              status: 'pending',
              title: 'Demande envoyée',
              timestamp: b.createdAt
                ? new Date(b.createdAt).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : 'Initiale',
              description: 'Demande enregistrée sur la plateforme HomeCare.',
              completed: true,
            },
            {
              status: 'confirmed',
              title: 'Confirmée par l’artisan',
              timestamp: isConfirmed ? 'Confirmée' : 'En attente',
              description: b.provider?.name
                ? `${b.provider.name} a accepté votre intervention.`
                : 'En attente d’acceptation par un artisan partenaire.',
              completed: isConfirmed,
            },
            {
              status: 'in_progress',
              title: 'Artisan en route / Sur place',
              timestamp: isInProgress || isCompleted ? 'En cours' : 'À venir',
              description: 'L’artisan est en déplacement ou sur place pour les travaux.',
              completed: isInProgress || isCompleted,
              current: isInProgress,
            },
            {
              status: 'completed',
              title: 'Intervention terminée',
              timestamp: isCompleted ? 'Terminée' : 'À venir',
              description: isCompleted
                ? 'Travaux validés avec succès.'
                : 'Validation de la fin des travaux et déblocage des fonds.',
              completed: isCompleted,
              current: isCompleted,
            },
          ];
        }

        // Pricing fallback
        if (!b.pricing) {
          b.pricing = {
            basePrice: 50,
            urgencyFee: 0,
            platformFee: 5,
            discount: 0,
            total: 55,
          };
        }

        setBooking(b);
      } catch (err: any) {
        setError(err.message || 'Erreur lors du chargement de l’intervention');
      } finally {
        setLoading(false);
      }
    };

    fetchBooking();
  }, [id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;

    setChatMessages((prev) => [
      ...prev,
      {
        sender: isProvider ? 'provider' : 'user',
        text: newMsg.trim(),
        time: 'À l’instant',
      },
    ]);
    setNewMsg('');
  };

  const handleConfirmCompletion = async () => {
    if (!booking) return;
    try {
      const token = localStorage.getItem('homecare_token');
      const res = await fetch(`/api/bookings/${booking.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'completed' }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.booking) {
          setBooking(data.booking);
        } else {
          setBooking((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'completed',
                  timeline: (prev.timeline || []).map((step) =>
                    step.status === 'completed'
                      ? { ...step, completed: true, current: true, timestamp: 'À l’instant' }
                      : { ...step, current: false }
                  ),
                }
              : null
          );
        }
        setActionNotice(
          `Intervention validée avec succès ! Le client ${booking.client?.name || ''} a été notifié pour procéder au règlement.`
        );
      } else {
        alert('Erreur lors de la validation');
      }
    } catch (e) {
      console.error(e);
      alert('Erreur réseau');
    }
  };

  const handleCancelBooking = async () => {
    if (!booking) return;
    if (window.confirm('Êtes-vous sûr de vouloir annuler cette intervention ?')) {
      try {
        const token = localStorage.getItem('homecare_token');
        const res = await fetch(`/api/bookings/${booking.id}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: 'cancelled' }),
        });

        if (res.ok) {
          setBooking((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'cancelled',
                  timeline: [
                    ...(prev.timeline || []),
                    {
                      status: 'cancelled',
                      title: 'Intervention Annulée',
                      timestamp: 'À l’instant',
                      description: 'La réservation a été annulée.',
                      completed: true,
                      current: true,
                    },
                  ],
                }
              : null
          );
          setActionNotice('La réservation a bien été annulée.');
        } else {
          alert('Erreur lors de l’annulation');
        }
      } catch (e) {
        console.error(e);
        alert('Erreur réseau');
      }
    }
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'in_progress':
        return <span className="hc-badge-status in-progress">⚡ En cours</span>;
      case 'confirmed':
        return <span className="hc-badge-status confirmed">✓ Confirmée</span>;
      case 'completed':
        return <span className="hc-badge-status completed">🎉 Travaux Terminés</span>;
      case 'cancelled':
        return <span className="hc-badge-status cancelled">✕ Annulée</span>;
      default:
        return <span className="hc-badge-status pending">⏳ En attente</span>;
    }
  };

  if (loading) {
    return (
      <div className="hc-bdetails-page" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⏳</div>
        <h3 style={{ fontSize: '1.25rem', color: '#1E293B' }}>Chargement de l'intervention...</h3>
        <p style={{ color: '#64748B', fontSize: '0.92rem' }}>Récupération des données depuis la base de données PostgreSQL...</p>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="hc-bdetails-page" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⚠️</div>
        <h3 style={{ fontSize: '1.25rem', color: '#1E293B' }}>{error || 'Intervention introuvable'}</h3>
        <p style={{ color: '#64748B', marginBottom: '24px', fontSize: '0.92rem' }}>
          Cette intervention n'existe pas ou n'est plus accessible.
        </p>
        <button
          type="button"
          className="hc-btn hc-btn-primary"
          onClick={() => navigate(isProvider ? '/provider/dashboard' : '/bookings')}
        >
          ← Retour à mes interventions
        </button>
      </div>
    );
  }

  const clientName = booking.client?.name || 'Client';
  const clientPhone = booking.client?.phone || 'Non renseigné';
  const clientAddress = booking.client?.address || booking.address || 'Adresse convenue';

  const providerName = booking.provider?.name || 'Artisan en cours d’affectation';
  const providerTitle = booking.provider?.title || 'Artisan Professionnel';
  const providerPhone = booking.provider?.phone || 'Contact via HomeCare';
  const providerAvatar = booking.provider?.avatarUrl || '👨‍🔧';
  const providerRating = booking.provider?.rating || 5.0;
  const providerReviewsCount = booking.provider?.reviewsCount || 0;
  const providerDistance = booking.provider?.distance || 'À proximité';

  const formattedDate = booking.scheduledDate
    ? new Date(booking.scheduledDate).toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : 'Date à convenir';

  return (
    <div className="hc-bdetails-page">
      <div className="hc-bdetails-container">
        {/* Top Header */}
        <div className="hc-bdetails-top-bar">
          <div className="hc-bdetails-title-row">
            <button
              type="button"
              className="hc-back-link"
              onClick={() => navigate(isProvider ? '/provider/dashboard' : '/bookings')}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 0,
                font: 'inherit',
                display: 'inline-flex',
                alignItems: 'center',
              }}
            >
              ← {isProvider ? 'Retour au tableau de bord pro' : 'Retour à mes réservations'}
            </button>
            <div className="hc-ref-wrapper">
              <h1 className="hc-bdetails-title">Réservation #{booking.referenceNumber || booking.id}</h1>
              {getStatusBadge(booking.status)}
            </div>
            <span className="hc-bdetails-date-created">
              Prévue le {formattedDate} {booking.scheduledTime ? `(${booking.scheduledTime})` : ''}
            </span>
          </div>

          <div className="hc-bdetails-quick-actions">
            {isProvider ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address || '')}`}
                target="_blank"
                rel="noreferrer"
                className="hc-btn hc-btn-primary"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                📍 Itinéraire GPS Client
              </a>
            ) : (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={() => navigate(`/tracking/${booking.referenceNumber || booking.id}`)}
              >
                📍 Suivre l'intervention (GPS)
              </button>
            )}
            <button
              type="button"
              className="hc-btn hc-btn-secondary"
              onClick={() => setShowChatModal(true)}
            >
              💬 {isProvider ? 'Chat Client' : 'Chat Artisan'}
            </button>
            <button
              type="button"
              className="hc-btn hc-btn-secondary"
              onClick={() => alert(`Téléphone : ${isProvider ? clientPhone : providerPhone}`)}
            >
              📞 {isProvider ? 'Appeler Client' : 'Appeler Pro'}
            </button>

            {/* Provider completion validation */}
            {isProvider && booking.status !== 'completed' && booking.status !== 'cancelled' && (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700 }}
                onClick={handleConfirmCompletion}
              >
                ✓ Valider la fin d'intervention
              </button>
            )}

            {/* Client payment button */}
            {!isProvider && booking.status === 'completed' && (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                style={{
                  background: '#059669',
                  borderColor: '#059669',
                  color: '#fff',
                  fontWeight: 700,
                  animation: 'pulse 2s infinite',
                }}
                onClick={() => navigate(`/payment/${booking.referenceNumber || booking.id}`)}
              >
                💳 Payer maintenant ({(booking.pricing?.total || 0).toFixed(2)} €)
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div
            className="hc-alert hc-alert-success hc-notice-banner"
            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <span>✓</span> {actionNotice}
            </div>
            <button
              type="button"
              onClick={() => setActionNotice('')}
              style={{
                background: 'none',
                border: '1px solid currentColor',
                borderRadius: '4px',
                padding: '2px 8px',
                fontSize: '0.75rem',
                cursor: 'pointer',
                color: 'inherit',
              }}
            >
              Fermer
            </button>
          </div>
        )}

        {/* Highlighted Banner for Client when status is completed */}
        {!isProvider && booking.status === 'completed' && (
          <div
            style={{
              background: '#ECFDF5',
              border: '2px solid #10B981',
              borderRadius: '12px',
              padding: '16px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '2rem' }}>🎉</span>
              <div>
                <strong style={{ fontSize: '1.05rem', color: '#065F46', display: 'block' }}>
                  Mission validée par l'artisan {providerName} !
                </strong>
                <span style={{ color: '#047857', fontSize: '0.9rem' }}>
                  Les travaux sont terminés. Veuillez procéder au règlement de{' '}
                  <strong>{(booking.pricing?.total || 0).toFixed(2)} €</strong> pour débloquer les fonds sous séquestre.
                </span>
              </div>
            </div>
            <button
              type="button"
              className="hc-btn hc-btn-primary"
              style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700, padding: '12px 20px' }}
              onClick={() => navigate(`/payment/${booking.referenceNumber || booking.id}`)}
            >
              💳 Procéder au paiement sécurisé →
            </button>
          </div>
        )}

        {/* Highlighted Banner for Provider when status is completed */}
        {isProvider && booking.status === 'completed' && (
          <div
            style={{
              background: '#EFF6FF',
              border: '2px solid #3B82F6',
              borderRadius: '12px',
              padding: '16px 20px',
              marginBottom: '24px',
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
            }}
          >
            <span style={{ fontSize: '2rem' }}>⏳</span>
            <div>
              <strong style={{ fontSize: '1.05rem', color: '#1E40AF', display: 'block' }}>
                Fin de mission déclarée — En attente du règlement client
              </strong>
              <span style={{ color: '#1D4ED8', fontSize: '0.9rem' }}>
                Votre validation a été notifiée à {clientName}. Dès que le paiement sous séquestre est libéré, vos{' '}
                <strong>{((booking.pricing?.total || 0) - (booking.pricing?.platformFee || 0)).toFixed(2)} €</strong> nets seront versés sur votre compte.
              </span>
            </div>
          </div>
        )}

        {/* Main Grid */}
        <div className="hc-bdetails-grid">
          {/* Left Column: Timeline & Map */}
          <div className="hc-bdetails-main">
            {/* Timeline Section */}
            <div className="hc-panel hc-timeline-panel">
              <h2 className="hc-panel-heading">Suivi de l'intervention</h2>

              <div className="hc-vertical-timeline">
                {booking.timeline.map((step, idx) => {
                  return (
                    <div
                      key={idx}
                      className={`hc-timeline-step ${step.completed ? 'completed' : ''} ${step.current ? 'current' : ''}`}
                    >
                      <div className="hc-timeline-dot-wrapper">
                        <div className="hc-timeline-dot">
                          {step.completed && !step.current ? '✓' : ''}
                        </div>
                        {idx < booking.timeline.length - 1 && <div className="hc-timeline-line"></div>}
                      </div>

                      <div className="hc-timeline-content">
                        <div className="hc-timeline-header">
                          <span className="hc-step-title-text">{step.title}</span>
                          <span className="hc-step-time">{step.timestamp}</span>
                        </div>
                        <p className="hc-step-desc-text">{step.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Provider GPS Map Placeholder */}
            <div className="hc-panel hc-map-panel">
              <div className="hc-panel-header-with-badge">
                <h2 className="hc-panel-heading">Localisation en temps réel</h2>
                <span className="hc-gps-pulse-badge">🔴 Signal GPS Actif</span>
              </div>

              <div className="hc-map-placeholder">
                <div className="hc-map-grid-overlay"></div>
                <div className="hc-map-route-line"></div>

                {/* Client Pin */}
                <div className="hc-map-pin client-pin" title={isProvider ? 'Domicile du client' : 'Votre domicile'}>
                  <span className="hc-pin-icon">🏠</span>
                  <span className="hc-pin-label">{isProvider ? clientName : 'Votre domicile'}</span>
                </div>

                {/* Provider Pin */}
                <div className="hc-map-pin provider-pin" title={isProvider ? 'Votre véhicule' : 'Position de l\'artisan'}>
                  <span className="hc-pin-icon">🚐</span>
                  <span className="hc-pin-label">{isProvider ? 'Votre position' : `${providerName}`}</span>
                </div>

                <div className="hc-map-footer-info">
                  <span className="hc-map-dist">📍 Distance : {providerDistance}</span>
                  <span className="hc-map-eta">⏱️ Adresse : {booking.address}</span>
                </div>
              </div>
            </div>

            {/* Service & Intervention Details */}
            <div className="hc-panel hc-service-details-panel">
              <h2 className="hc-panel-heading">Détails de la mission</h2>

              <div className="hc-details-list">
                <div className="hc-detail-item">
                  <span className="hc-detail-icon">{booking.serviceIcon || '🔧'}</span>
                  <div>
                    <div className="hc-detail-label">Catégorie de service</div>
                    <div className="hc-detail-value">{booking.serviceCategory}</div>
                  </div>
                </div>

                <div className="hc-detail-item">
                  <span className="hc-detail-icon">📅</span>
                  <div>
                    <div className="hc-detail-label">Créneau prévu</div>
                    <div className="hc-detail-value">
                      {formattedDate} {booking.scheduledTime ? `(${booking.scheduledTime})` : ''}
                    </div>
                  </div>
                </div>

                <div className="hc-detail-item">
                  <span className="hc-detail-icon">📍</span>
                  <div>
                    <div className="hc-detail-label">Adresse d'intervention</div>
                    <div className="hc-detail-value">{booking.address}</div>
                    {booking.notes && <div className="hc-detail-sub">Note : {booking.notes}</div>}
                  </div>
                </div>

                <div className="hc-detail-item">
                  <span className="hc-detail-icon">📝</span>
                  <div>
                    <div className="hc-detail-label">Description du problème</div>
                    <div className="hc-detail-value">{booking.description}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Role-Aware Party Card & Pricing */}
          <div className="hc-bdetails-sidebar">
            {isProvider ? (
              /* PRO VIEW: Client Card */
              <div className="hc-panel hc-prov-card-compact" style={{ borderLeft: '4px solid #10B981' }}>
                <span className="hc-prov-compact-badge" style={{ background: '#ECFDF5', color: '#059669' }}>
                  👤 Votre client
                </span>
                <div className="hc-prov-compact-header">
                  <div
                    className="hc-prov-compact-avatar"
                    style={{
                      background: '#E0E7FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.5rem',
                    }}
                  >
                    👤
                  </div>
                  <div>
                    <h3 className="hc-prov-compact-name">{clientName}</h3>
                    <div className="hc-prov-compact-title">Client vérifié HomeCare</div>
                    <div style={{ fontSize: '0.85rem', color: '#4B5563', marginTop: '4px' }}>
                      📞 {clientPhone}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    margin: '14px 0',
                    padding: '10px 12px',
                    background: '#F8FAFC',
                    borderRadius: '8px',
                    fontSize: '0.82rem',
                    color: '#4B5563',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <div style={{ fontWeight: 600, color: '#1E293B', marginBottom: '4px' }}>
                    📍 Adresse du chantier :
                  </div>
                  <div>{clientAddress}</div>
                </div>

                <div className="hc-prov-compact-actions">
                  <button
                    type="button"
                    className="hc-btn hc-btn-primary hc-w-full"
                    onClick={() => setShowChatModal(true)}
                  >
                    💬 Ouvrir la conversation
                  </button>
                  <a
                    href={`tel:${clientPhone}`}
                    className="hc-btn hc-btn-secondary hc-w-full"
                    style={{ textAlign: 'center', textDecoration: 'none' }}
                  >
                    📞 Appeler {clientName.split(' ')[0]}
                  </a>
                </div>
              </div>
            ) : (
              /* CLIENT VIEW: Provider Card */
              <div className="hc-panel hc-prov-card-compact">
                <span className="hc-prov-compact-badge">Votre intervenant</span>
                <div className="hc-prov-compact-header">
                  <div className="hc-prov-compact-avatar">{providerAvatar}</div>
                  <div>
                    <h3 className="hc-prov-compact-name">{providerName}</h3>
                    <div className="hc-prov-compact-title">{providerTitle}</div>
                    <div className="hc-prov-compact-rating">
                      ★ {providerRating} ({providerReviewsCount} avis)
                    </div>
                  </div>
                </div>

                <div className="hc-prov-compact-actions">
                  <button
                    type="button"
                    className="hc-btn hc-btn-primary hc-w-full"
                    onClick={() => setShowChatModal(true)}
                  >
                    💬 Ouvrir la conversation
                  </button>
                  {booking.provider?.id && (
                    <button
                      type="button"
                      className="hc-btn hc-btn-secondary hc-w-full"
                      onClick={() => navigate(`/provider/${booking.provider?.id}`)}
                    >
                      Consulter le profil complet
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="hc-panel hc-pricing-breakdown-card">
              <h3 className="hc-panel-heading">
                {isProvider ? 'Rémunération de la mission' : 'Détail financier'}
              </h3>

              <div className="hc-price-rows">
                <div className="hc-p-row">
                  <span>{isProvider ? 'Tarif horaire convenu' : 'Forfait de base artisan'}</span>
                  <span>{(booking.pricing?.basePrice || 0).toFixed(2)} €</span>
                </div>
                {(booking.pricing?.urgencyFee || 0) > 0 && (
                  <div className="hc-p-row">
                    <span>Majoration Urgence Prioritaire</span>
                    <span>+{(booking.pricing?.urgencyFee || 0).toFixed(2)} €</span>
                  </div>
                )}
                <div className="hc-p-row">
                  <span>{isProvider ? 'Commission plateforme HomeCare' : 'Frais de protection & séquestre'}</span>
                  <span>
                    {isProvider
                      ? `-${(booking.pricing?.platformFee || 0).toFixed(2)} €`
                      : `${(booking.pricing?.platformFee || 0).toFixed(2)} €`}
                  </span>
                </div>

                <div className="hc-price-hr"></div>

                <div className="hc-p-row total">
                  <span>{isProvider ? 'Votre gain net garanti' : 'Total Garanti TTC'}</span>
                  <span className="hc-total-val" style={{ color: isProvider ? '#059669' : '#2563EB' }}>
                    {isProvider
                      ? `${((booking.pricing?.total || 0) - (booking.pricing?.platformFee || 0)).toFixed(2)} €`
                      : `${(booking.pricing?.total || 0).toFixed(2)} €`}
                  </span>
                </div>
              </div>

              <div
                className="hc-escrow-badge"
                style={isProvider ? { background: '#ECFDF5', border: '1px solid #D1FAE5' } : undefined}
              >
                <span className="hc-escrow-icon">🛡️</span>
                <div className="hc-escrow-text" style={isProvider ? { color: '#065F46' } : undefined}>
                  <strong>{isProvider ? 'Garantie de paiement :' : 'Paiement sous séquestre :'}</strong>{' '}
                  {isProvider
                    ? 'Les fonds du client sont sécurisés par HomeCare et versés dès la fin de mission.'
                    : 'Les fonds restent protégés par HomeCare jusqu’à la confirmation de fin de mission.'}
                </div>
              </div>

              {/* CLIENT PAYMENT CTA CARD: When status is completed */}
              {!isProvider && booking.status === 'completed' && (
                <div
                  style={{
                    marginTop: '16px',
                    padding: '14px',
                    background: '#ECFDF5',
                    border: '1.5px solid #10B981',
                    borderRadius: '10px',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#065F46', marginBottom: '6px' }}>
                    💳 Règlement en attente
                  </div>
                  <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#047857', lineHeight: 1.4 }}>
                    Cliquez ci-dessous pour régler et débloquer les fonds de l'artisan.
                  </p>
                  <button
                    type="button"
                    className="hc-btn hc-btn-primary hc-w-full"
                    style={{
                      background: '#059669',
                      borderColor: '#059669',
                      color: '#fff',
                      fontWeight: 700,
                      padding: '12px',
                    }}
                    onClick={() => navigate(`/payment/${booking.referenceNumber || booking.id}`)}
                  >
                    Payer maintenant ({(booking.pricing?.total || 0).toFixed(2)} €) →
                  </button>
                </div>
              )}

              {/* Cancellation button: only available before completion and for client */}
              {!isProvider && booking.status !== 'cancelled' && booking.status !== 'completed' && (
                <button type="button" className="hc-btn-cancel-link" onClick={handleCancelBooking}>
                  Annuler cette réservation
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Chat Drawer / Modal */}
        {showChatModal && (
          <div className="hc-chat-modal-backdrop">
            <div className="hc-chat-modal">
              <div className="hc-chat-header">
                <div className="hc-chat-header-user">
                  <span className="hc-chat-avatar">{isProvider ? '👤' : providerAvatar}</span>
                  <div>
                    <div className="hc-chat-user-name">
                      {isProvider ? `${clientName} (Client)` : `${providerName} (Artisan)`}
                    </div>
                    <div className="hc-chat-user-status">En ligne sur HomeCare</div>
                  </div>
                </div>
                <button
                  type="button"
                  className="hc-chat-close-btn"
                  onClick={() => setShowChatModal(false)}
                >
                  ✕
                </button>
              </div>

              <div className="hc-chat-messages-container">
                {chatMessages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '30px 10px', color: '#94A3B8' }}>
                    Démarrez votre conversation concernant l'intervention #{booking.referenceNumber || booking.id}.
                  </div>
                ) : (
                  chatMessages.map((msg, i) => {
                    const isMe = isProvider ? msg.sender === 'provider' : msg.sender === 'user';
                    return (
                      <div key={i} className={`hc-chat-bubble-row ${isMe ? 'user' : 'provider'}`}>
                        <div className="hc-chat-bubble">
                          <p className="hc-chat-text">{msg.text}</p>
                          <span className="hc-chat-timestamp">{msg.time}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form onSubmit={handleSendMessage} className="hc-chat-input-bar">
                <input
                  type="text"
                  placeholder="Écrivez votre message..."
                  className="hc-chat-input"
                  value={newMsg}
                  onChange={(e) => setNewMsg(e.target.value)}
                />
                <button type="submit" className="hc-chat-send-btn">
                  Envoyer
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingDetails;
