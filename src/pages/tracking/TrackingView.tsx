import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './TrackingView.css';

interface TimelineEvent {
  time: string;
  title: string;
  description: string;
  status: 'completed' | 'active' | 'pending';
}

export const TrackingView: React.FC = () => {
  const navigate = useNavigate();
  // Current step in the service lifecycle
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(1);
  const [etaMinutes, setEtaMinutes] = useState<number>(12);
  const [showCallModal, setShowCallModal] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');

  // Mock booking data
  const booking: any = {
    id: 'HC-2026-8942',
    serviceTitle: 'Réparation de fuite d’eau cuisine',
    category: 'Plomberie',
    clientId: 'client-101',
    clientName: 'Thomas Martin',
    clientAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
    clientPhone: '+33 6 12 34 56 78',
    providerId: 'prov-202',
    providerName: 'Marc Dupont',
    providerAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80',
    providerPhone: '+33 6 98 76 54 32',
    providerSpecialty: 'Plombier Chauffagiste Certifié',
    date: '15 Octobre 2026',
    time: '14:30',
    address: '142 Avenue des Champs-Élysées, 75008 Paris',
    status: 'provider_en_route',
    amount: 85.0,
    commission: 8.5,
    total: 93.5,
    durationHours: 1.5,
    etaMinutes: 12,
  };

  const steps = [
    { key: 'confirmed', label: 'Réservation confirmée' },
    { key: 'provider_en_route', label: 'En route' },
    { key: 'on_site', label: 'Sur place' },
    { key: 'in_progress', label: 'Intervention' },
    { key: 'completed', label: 'Terminé' },
  ];

  // Countdown effect simulation
  useEffect(() => {
    if (etaMinutes <= 0) return;
    const timer = setInterval(() => {
      setEtaMinutes((prev) => (prev > 1 ? prev - 1 : 1));
    }, 60000); // ticks every minute
    return () => clearInterval(timer);
  }, [etaMinutes]);

  const timelineEvents: TimelineEvent[] = [
    {
      time: '14:18',
      title: 'Prestataire en route',
      description: 'Marc a pris la route à bord de son véhicule utilitaire (Renault Kangoo)',
      status: currentStepIndex >= 1 ? 'completed' : 'pending',
    },
    {
      time: '14:05',
      title: 'Matériel préparé',
      description: 'Pièces de rechange et outillage vérifiés',
      status: currentStepIndex >= 1 ? 'completed' : 'pending',
    },
    {
      time: '13:50',
      title: 'Réservation confirmée',
      description: 'La mission a été validée et le montant bloqué sous séquestre sécurisé',
      status: 'completed',
    },
    {
      time: '13:45',
      title: 'Demande créée',
      description: 'Devis initial de 85,00 € accepté par le client',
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
            <span>Réf:</span> {booking.id}
          </div>
          <h1>Suivi en Temps Réel</h1>
          <p style={{ margin: '4px 0 0 0', color: '#6B7280', fontSize: '0.95rem' }}>
            {booking.serviceTitle} • {booking.date} à {booking.time}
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
                onClick={() => {
                  setCurrentStepIndex(idx);
                  if (idx === 4) {
                    navigate(`/payment/${booking.id}`);
                  }
                }}
                title={idx === 4 ? 'Cliquer pour terminer et passer au paiement' : step.label}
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
            {/* Grid overlay */}
            <div className="map-grid-overlay"></div>

            {/* Simulated streets */}
            <div className="map-road-1"></div>
            <div className="map-road-2"></div>

            {/* SVG Route Path */}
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
                <div className="eta-text-label">Arrivée estimée</div>
                <div className="eta-time-value">
                  {currentStepIndex === 0
                    ? 'En attente'
                    : currentStepIndex === 1
                    ? `${etaMinutes} min`
                    : currentStepIndex === 2
                    ? 'Arrivé sur place'
                    : currentStepIndex === 3
                    ? 'Intervention en cours'
                    : 'Mission terminée'}
                </div>
              </div>
            </div>

            {/* Provider Vehicle Marker with animation */}
            <div
              className="provider-moving-marker"
              style={{
                left: currentStepIndex === 1 ? '38%' : currentStepIndex > 1 ? '78%' : '20%',
                top: currentStepIndex === 1 ? '55%' : currentStepIndex > 1 ? '33%' : '70%',
              }}
            >
              <div className="vehicle-pulse-ring"></div>
              <div className="vehicle-circle">🚗</div>
              <div className="provider-tag">Marc Dupont</div>
            </div>

            {/* Client Destination Pin */}
            <div className="client-destination-pin">
              <div className="pin-bubble-dest">
                <span>📍</span> Votre Domicile
              </div>
              <div className="pin-icon-dest"></div>
            </div>

            {/* Map control button */}
            <button
              className="map-recenter-btn"
              onClick={() => alert('Carte recentrée sur la position du prestataire.')}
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
                <div className="loc-address">{booking.address}</div>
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
                Trajet fluide (3,4 km)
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
                <img
                  src={booking.providerAvatar}
                  alt={booking.providerName}
                  className="provider-avatar"
                />
                <span className="provider-verified-check" title="Identité et compétences vérifiées">
                  ✓
                </span>
              </div>
              <div className="provider-name-info">
                <h3>{booking.providerName}</h3>
                <div className="provider-specialty">{booking.providerSpecialty}</div>
                <div className="provider-rating-row">
                  <span className="star-filled">★</span>
                  <span>4.9</span>
                  <span style={{ color: '#6B7280', fontWeight: 'normal' }}>(124 avis)</span>
                </div>
              </div>
            </div>

            <div className="provider-vehicle-info">
              <span>🚗 Renault Kangoo Blanche</span>
              <span style={{ fontWeight: 600 }}>AB-123-CD</span>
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
                onClick={() => navigate('/chat/HC-2026-8942')}
              >
                💬 Message
              </button>
            </div>

            {currentStepIndex === 4 ? (
              <div style={{ marginTop: '16px', padding: '14px', background: '#ECFDF5', border: '2px solid #10B981', borderRadius: '10px', textAlign: 'center' }}>
                <div style={{ fontWeight: 700, color: '#065F46', marginBottom: '6px', fontSize: '1rem' }}>
                  🎉 Mission terminée !
                </div>
                <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#047857' }}>
                  L'intervention a été complétée. Procédez au paiement pour débloquer les fonds sous séquestre.
                </p>
                <button
                  className="btn-primary-action"
                  style={{ background: '#059669', borderColor: '#059669', width: '100%', padding: '12px', fontWeight: 700, fontSize: '0.95rem' }}
                  onClick={() => navigate(`/payment/${booking.id}`)}
                >
                  💳 Payer maintenant ({booking.total.toFixed(2)} €) →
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

      {/* Interactive Simulation Controls */}
      <div className="sim-controls-bar">
        <span style={{ fontSize: '0.88rem', fontWeight: 600, color: '#374151' }}>
          🎮 Démonstration interactive de la progression :
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {steps.map((st, i) => (
            <button
              key={st.key}
              className="sim-btn"
              style={{
                backgroundColor: currentStepIndex === i ? (i === 4 ? '#059669' : '#2563EB') : '#FFFFFF',
                color: currentStepIndex === i ? '#FFFFFF' : '#374151',
                borderColor: i === 4 ? '#059669' : undefined,
                fontWeight: i === 4 ? 700 : undefined,
              }}
              onClick={() => {
                setCurrentStepIndex(i);
                if (i === 4) {
                  navigate(`/payment/${booking.id}`);
                }
              }}
            >
              Étape {i + 1} : {st.label} {i === 4 ? '💳' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Call Modal */}
      {showCallModal && (
        <div className="tracking-modal-backdrop" onClick={() => setShowCallModal(false)}>
          <div className="tracking-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Appel téléphonique</h3>
              <button className="modal-close-btn" onClick={() => setShowCallModal(false)}>
                ✕
              </button>
            </div>
            <p>Numéro masqué et sécurisé via la passerelle HomeCare :</p>
            <div
              style={{
                fontSize: '1.4rem',
                fontWeight: 700,
                textAlign: 'center',
                margin: '20px 0',
                color: '#2563EB',
                padding: '12px',
                background: '#EFF6FF',
                borderRadius: '8px',
              }}
            >
              {booking.providerPhone}
            </div>
            <p style={{ fontSize: '0.85rem', color: '#6B7280' }}>
              Vos coordonnées personnelles restent confidentielles pendant tout l'échange.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '20px' }}>
              <button
                className="btn-primary-action"
                style={{ width: '100%' }}
                onClick={() => setShowCallModal(false)}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="tracking-modal-backdrop" onClick={() => setShowCancelModal(false)}>
          <div className="tracking-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Annulation de la réservation</h3>
              <button className="modal-close-btn" onClick={() => setShowCancelModal(false)}>
                ✕
              </button>
            </div>
            <p style={{ fontSize: '0.9rem', color: '#4B5563' }}>
              Attention : l'annulation à moins de 2 heures du rendez-vous peut entraîner des frais
              selon nos conditions générales.
            </p>
            <div style={{ marginTop: '14px' }}>
              <label
                style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, marginBottom: '6px' }}
              >
                Motif d'annulation :
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #D1D5DB',
                  fontSize: '0.9rem',
                }}
              >
                <option value="">Sélectionnez un motif...</option>
                <option value="emergency">Imprévu / Urgence personnelle</option>
                <option value="provider_late">Retard trop important du prestataire</option>
                <option value="solved">Problème déjà résolu par moi-même</option>
                <option value="other">Autre motif</option>
              </select>
            </div>
            <div
              style={{
                display: 'flex',
                gap: '10px',
                justifyContent: 'flex-end',
                marginTop: '24px',
              }}
            >
              <button
                className="btn-secondary-action"
                onClick={() => setShowCancelModal(false)}
              >
                Conserver la réservation
              </button>
              <button
                className="btn-cancel-action"
                style={{ width: 'auto' }}
                onClick={() => {
                  alert('Votre réservation a été annulée. Un remboursement a été initié.');
                  setShowCancelModal(false);
                  navigate('/bookings');
                }}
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
