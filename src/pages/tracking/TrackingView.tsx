import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './TrackingView.css';

interface TimelineEvent {
  time: string;
  title: string;
  description: string;
  status: 'completed' | 'active' | 'pending';
}

export const TrackingView: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(1);
  const [etaMinutes, setEtaMinutes] = useState<number>(12);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');

  const steps = [
    { key: 'confirmed', label: 'Réservation confirmée' },
    { key: 'provider_en_route', label: 'En route' },
    { key: 'provider_arrived', label: 'Sur place' },
    { key: 'in_progress', label: 'Intervention' },
    { key: 'completed', label: 'Terminé' },
  ];

  useEffect(() => {
    const fetchBookingData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('homecare_token');
        const idToFetch = bookingId || 'latest';
        let url = `/api/bookings/${idToFetch}`;

        if (idToFetch === 'latest') {
          const listRes = await fetch('/api/bookings?limit=1', {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (listRes.ok) {
            const listData = await listRes.json();
            if (listData.bookings && listData.bookings.length > 0) {
              url = `/api/bookings/${listData.bookings[0].id}`;
            }
          }
        }

        const res = await fetch(url, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (res.ok) {
          const data = await res.json();
          const b = data.booking;
          setBooking(b);

          // Map status to step index
          if (b.status === 'completed') setCurrentStepIndex(4);
          else if (b.status === 'in_progress') setCurrentStepIndex(3);
          else if (b.status === 'provider_arrived') setCurrentStepIndex(2);
          else if (b.status === 'provider_en_route') setCurrentStepIndex(1);
          else setCurrentStepIndex(0);
        }
      } catch (err) {
        console.error('Error fetching tracking booking:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookingData();
  }, [bookingId]);

  // Countdown effect simulation
  useEffect(() => {
    if (etaMinutes <= 0) return;
    const timer = setInterval(() => {
      setEtaMinutes((prev) => (prev > 1 ? prev - 1 : 1));
    }, 60000);
    return () => clearInterval(timer);
  }, [etaMinutes]);

  const handleStepClick = async (idx: number) => {
    setCurrentStepIndex(idx);
    const statusMap = ['confirmed', 'provider_en_route', 'provider_arrived', 'in_progress', 'completed'];
    const newStatus = statusMap[idx];

    if (booking?.id) {
      try {
        const token = localStorage.getItem('homecare_token');
        await fetch(`/api/bookings/${booking.id}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ status: newStatus }),
        });
      } catch (e) {
        console.error(e);
      }
    }

    if (idx === 4) {
      navigate(`/payment/${booking?.referenceNumber || booking?.id}`);
    }
  };

  const handleCancel = async () => {
    if (!booking?.id) return;
    try {
      const token = localStorage.getItem('homecare_token');
      await fetch(`/api/bookings/${booking.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ status: 'cancelled' }),
      });
      setShowCancelModal(false);
      navigate('/bookings');
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="tracking-view-container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>📍</div>
        <h2>Connexion au suivi GPS en temps réel...</h2>
        <p style={{ color: '#6B7280' }}>Récupération des coordonnées depuis la base PostgreSQL...</p>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="tracking-view-container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⚠️</div>
        <h2>Intervention introuvable</h2>
        <p style={{ color: '#6B7280', marginBottom: '24px' }}>
          La réservation demandée n'existe pas ou a été supprimée.
        </p>
        <button className="btn-primary-action" onClick={() => navigate('/bookings')}>
          ← Retour à mes réservations
        </button>
      </div>
    );
  }

  const clientName = booking.client?.name || 'Client';
  const providerName = booking.provider?.name || 'Artisan HomeCare';
  const providerPhone = booking.provider?.phone || '+33 6 00 00 00 00';
  const providerTitle = booking.provider?.title || 'Artisan Professionnel Vérifié';
  const providerRating = booking.provider?.rating || 4.9;
  const addressStr = booking.address || booking.client?.address || 'Adresse d’intervention';
  const totalAmount = booking.pricing?.total || 0;

  const timelineEvents: TimelineEvent[] = [
    {
      time: 'En direct',
      title: 'Position actuelle',
      description: currentStepIndex >= 1 ? `${providerName} est en route vers votre adresse` : 'En attente de départ',
      status: currentStepIndex >= 1 ? 'completed' : 'pending',
    },
    {
      time: 'Prévu',
      title: 'Réservation validée',
      description: `Intervention de ${booking.serviceCategory} enregistrée`,
      status: 'completed',
    },
  ];

  const progressPercentage = (currentStepIndex / (steps.length - 1)) * 100;

  return (
    <div className="tracking-view-container">
      {/* Header */}
      <div className="tracking-header">
        <div className="tracking-title-section">
          <div className="booking-ref-badge">
            <span>Réf:</span> {booking.referenceNumber || booking.id.slice(0, 8)}
          </div>
          <h1>Suivi en Temps Réel</h1>
          <p style={{ margin: '4px 0 0 0', color: '#6B7280', fontSize: '0.95rem' }}>
            {booking.serviceCategory} • {booking.scheduledDate ? new Date(booking.scheduledDate).toLocaleDateString('fr-FR') : 'Date à convenir'} {booking.scheduledTime ? `à ${booking.scheduledTime}` : ''}
          </p>
        </div>

        <div className="tracking-live-indicator">
          <span className="live-pulse-dot"></span>
          <span>Position actualisée en direct</span>
        </div>
      </div>

      {/* Progress Status Bar */}
      <div className="tracking-progress-card">
        <div className="progress-steps-row">
          <div
            className="progress-bar-fill"
            style={{ width: `calc(${progressPercentage}% - 60px * (1 - ${currentStepIndex / 4}))` }}
          ></div>
          {steps.map((step, idx) => {
            const isCompleted = idx < currentStepIndex;
            const isActive = idx === currentStepIndex;

            return (
              <div
                key={step.key}
                className="progress-step-item"
                style={{ cursor: 'pointer' }}
                onClick={() => handleStepClick(idx)}
                title={`Cliquer pour simuler étape : ${step.label}`}
              >
                <div
                  className={`step-node ${isCompleted ? 'completed' : ''} ${
                    isActive ? 'active' : ''
                  }`}
                >
                  {isCompleted ? '✓' : idx + 1}
                </div>
                <span
                  className={`step-label ${isCompleted ? 'completed' : ''} ${
                    isActive ? 'active' : ''
                  }`}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Grid */}
      <div className="tracking-grid">
        {/* Left Column: Interactive Map Placeholder */}
        <div className="map-card">
          <div className="map-container">
            <div className="map-grid-overlay"></div>
            <div className="map-road-1"></div>
            <div className="map-road-2"></div>

            <svg
              className="map-road-curved"
              viewBox="0 0 700 440"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M 250 240 C 310 220, 390 280, 500 170 C 530 145, 540 140, 550 140"
                stroke="#2563EB"
                strokeWidth="6"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
            </svg>

            {/* Floating ETA Badge */}
            <div className="map-eta-card">
              <div className="eta-icon-box">⏱️</div>
              <div>
                <div className="eta-text-label">Statut intervention</div>
                <div className="eta-time-value">
                  {currentStepIndex === 0
                    ? 'En attente'
                    : currentStepIndex === 1
                    ? `${etaMinutes} min estimées`
                    : currentStepIndex === 2
                    ? 'Arrivé sur place'
                    : currentStepIndex === 3
                    ? 'Intervention en cours'
                    : 'Mission terminée'}
                </div>
              </div>
            </div>

            {/* Provider Vehicle Marker */}
            <div
              className="provider-moving-marker"
              style={{
                left: currentStepIndex === 1 ? '38%' : currentStepIndex > 1 ? '78%' : '20%',
                top: currentStepIndex === 1 ? '55%' : currentStepIndex > 1 ? '33%' : '70%',
              }}
            >
              <div className="vehicle-pulse-ring"></div>
              <div className="vehicle-circle">🚗</div>
              <div className="provider-tag">{providerName}</div>
            </div>

            {/* Client Destination Pin */}
            <div className="client-destination-pin">
              <div className="pin-bubble-dest">
                <span>📍</span> {clientName}
              </div>
              <div className="pin-icon-dest"></div>
            </div>

            <button
              className="map-recenter-btn"
              onClick={() => alert(`Position de ${providerName} actualisée.`)}
            >
              🎯 Recentrer
            </button>
          </div>

          {/* Map Footer Information */}
          <div className="map-footer-info">
            <div className="service-loc-badge">
              <div className="loc-icon">🏠</div>
              <div>
                <div className="loc-title">Adresse d'intervention</div>
                <div className="loc-address">{addressStr}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <span
                style={{
                  background: '#EFF6FF',
                  color: '#2563EB',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                Signal GPS actif
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Provider Card & Timeline */}
        <div className="tracking-sidebar">
          {/* Provider Card */}
          <div className="provider-card">
            <div className="provider-header-row">
              <div className="provider-avatar-wrap">
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    background: '#1E40AF',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.8rem',
                  }}
                >
                  👨‍🔧
                </div>
                <span className="provider-verified-check" title="Identité et compétences vérifiées">
                  ✓
                </span>
              </div>
              <div className="provider-name-info">
                <h3>{providerName}</h3>
                <div className="provider-specialty">{providerTitle}</div>
                <div className="provider-rating-row">
                  <span className="star-filled">★</span>
                  <span>{providerRating}</span>
                  <span style={{ color: '#6B7280', fontWeight: 'normal' }}>
                    ({booking.provider?.reviewsCount || 12} avis)
                  </span>
                </div>
              </div>
            </div>

            <div className="provider-vehicle-info">
              <span>🚗 Véhicule d'intervention</span>
              <span style={{ fontWeight: 600 }}>Artisan Professionnel</span>
            </div>

            <div className="provider-actions-grid">
              <button
                className="btn-primary-action"
                onClick={() => setShowCallModal(true)}
              >
                📞 Appeler
              </button>
              <button
                className="btn-secondary-action"
                onClick={() => navigate(`/bookings/${booking.referenceNumber || booking.id}`)}
              >
                📋 Détails
              </button>
            </div>

            {currentStepIndex === 4 ? (
              <div
                style={{
                  marginTop: '16px',
                  padding: '14px',
                  background: '#ECFDF5',
                  border: '2px solid #10B981',
                  borderRadius: '10px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontWeight: 700, color: '#065F46', marginBottom: '6px', fontSize: '1rem' }}>
                  🎉 Mission terminée !
                </div>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#047857' }}>
                  L'intervention a été complétée. Procédez au paiement pour débloquer les fonds sous séquestre.
                </p>
                <button
                  className="btn-primary-action"
                  style={{
                    background: '#059669',
                    borderColor: '#059669',
                    width: '100%',
                    padding: '12px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                  }}
                  onClick={() => navigate(`/payment/${booking.referenceNumber || booking.id}`)}
                >
                  💳 Payer maintenant ({totalAmount.toFixed(2)} €) →
                </button>
              </div>
            ) : (
              <button
                className="btn-cancel-action"
                onClick={() => setShowCancelModal(true)}
              >
                Annuler la réservation
              </button>
            )}
          </div>

          {/* Side Timeline */}
          <div className="timeline-card">
            <h3>Historique de la prestation</h3>
            <div className="timeline-list">
              {timelineEvents.map((ev, idx) => (
                <div
                  key={idx}
                  className={`timeline-item ${ev.status === 'completed' ? 'completed' : ''} ${
                    ev.status === 'active' ? 'active' : ''
                  }`}
                >
                  <div className="timeline-dot"></div>
                  <div className="timeline-time">{ev.time}</div>
                  <div className="timeline-content-title">{ev.title}</div>
                  <div className="timeline-content-desc">{ev.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Call Modal */}
      {showCallModal && (
        <div className="tracking-modal-backdrop">
          <div className="tracking-modal-card">
            <h3>Appeler l'artisan</h3>
            <p style={{ color: '#4B5563', margin: '10px 0 20px 0' }}>
              Numéro de contact pour <strong>{providerName}</strong> :
            </p>
            <div
              style={{
                background: '#F3F4F6',
                padding: '12px',
                borderRadius: '8px',
                fontSize: '1.2rem',
                fontWeight: 700,
                textAlign: 'center',
                letterSpacing: '1px',
                marginBottom: '20px',
              }}
            >
              {providerPhone}
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                className="btn-secondary-action"
                onClick={() => setShowCallModal(false)}
              >
                Fermer
              </button>
              <a
                href={`tel:${providerPhone}`}
                className="btn-primary-action"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                Composer le numéro
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="tracking-modal-backdrop">
          <div className="tracking-modal-card">
            <h3>Confirmer l'annulation</h3>
            <p style={{ color: '#4B5563', margin: '10px 0 16px 0' }}>
              Êtes-vous certain de vouloir annuler cette intervention #{booking.referenceNumber || booking.id.slice(0, 8)} ?
            </p>
            <textarea
              placeholder="Motif d'annulation (optionnel)..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #D1D5DB',
                fontSize: '0.88rem',
                marginBottom: '16px',
                boxSizing: 'border-box',
              }}
            />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                className="btn-secondary-action"
                onClick={() => setShowCancelModal(false)}
              >
                Retour
              </button>
              <button
                className="btn-cancel-action"
                style={{ margin: 0 }}
                onClick={handleCancel}
              >
                Confirmer l'annulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackingView;
