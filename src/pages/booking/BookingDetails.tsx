import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './BookingDetails.css';
import type { Booking, BookingStatus } from '../../types';

export const BookingDetails: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const isProvider = user?.role === 'prestataire';
  const [booking, setBooking] = useState<Booking>(() => {
    const savedStatus = (typeof localStorage !== 'undefined' ? localStorage.getItem('homecare_booking_status_bk-9182') : null) as BookingStatus | null;
    const initialStatus: BookingStatus = savedStatus || 'in_progress';
    const isCompleted = initialStatus === 'completed';
    return {
      id: 'bk-9182',
      referenceNumber: 'HC-2024-9182',
      status: initialStatus,
      serviceCategory: 'Plomberie & Chauffage',
      serviceIcon: '🔧',
      description: 'Recherche et colmatage de fuite d’eau sous l’évier de la cuisine avec remplacement de siphon défectueux.',
      urgency: 'urgent',
      scheduledDate: '18 Octobre 2024',
      scheduledTime: '11:00 - 13:00',
      createdAt: '17 Octobre 2024 à 16:30',
      address: '15 Rue de Rivoli, Bâtiment B, 2e étage, 75001 Paris',
      notes: 'Digicode porte d’entrée : 4291B. Interphone : Dupont.',
      client: {
        id: 'usr-1049',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, 75001 Paris'
      },
      provider: {
        id: 'prov-204',
        name: 'Laurent Moreau',
        title: 'Plombier Chauffagiste Certifié',
        phone: '06 78 90 12 34',
        avatarUrl: '👨‍🔧',
        rating: 4.9,
        reviewsCount: 148,
        hourlyRate: 55,
        distance: 'En route (estimé à 800m)'
      },
      pricing: {
        basePrice: 55.0,
        urgencyFee: 25.0,
        platformFee: 4.90,
        discount: 0,
        total: 84.90
      },
      timeline: [
        {
          status: 'pending',
          title: 'Demande créée',
          timestamp: '17 Oct. 16:30',
          description: 'La demande a été enregistrée et transmise à l’artisan.',
          completed: true
        },
        {
          status: 'confirmed',
          title: 'Confirmée par l’artisan',
          timestamp: '17 Oct. 16:42',
          description: 'Laurent Moreau a accepté votre intervention.',
          completed: true
        },
        {
          status: 'in_progress',
          title: 'Artisan en route / Sur place',
          timestamp: '18 Oct. 10:45',
          description: 'L’artisan est actuellement en déplacement vers votre adresse.',
          completed: true,
          current: !isCompleted
        },
        {
          status: 'completed',
          title: 'Intervention terminée',
          timestamp: isCompleted ? '18 Oct. 11:30' : 'En attente',
          description: isCompleted ? 'Travaux validés par Laurent Moreau.' : 'Validation de la fin des travaux et déblocage du paiement.',
          completed: isCompleted,
          current: isCompleted
        }
      ]
    };
  });

  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'provider'; text: string; time: string }[]>([
    { sender: 'provider', text: 'Bonjour Alexandre, je suis en route avec les pièces de rechange nécessaires.', time: '10:48' },
    { sender: 'user', text: 'Parfait Laurent ! Le digicode est 4291B au rez-de-chaussée.', time: '10:50' },
    { sender: 'provider', text: 'Bien reçu, j’arrive dans environ 10 minutes !', time: '10:52' }
  ]);
  const [newMsg, setNewMsg] = useState('');
  const [actionNotice, setActionNotice] = useState<string>('');

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMsg.trim()) return;

    setChatMessages((prev) => [
      ...prev,
      { sender: isProvider ? 'provider' : 'user', text: newMsg.trim(), time: 'À l’instant' }
    ]);
    setNewMsg('');
  };

  const handleConfirmCompletion = () => {
    try {
      localStorage.setItem('homecare_booking_status_bk-9182', 'completed');
    } catch {}
    setBooking((prev) => ({
      ...prev,
      status: 'completed',
      timeline: prev.timeline.map((step) =>
        step.status === 'completed'
          ? { ...step, completed: true, current: true, timestamp: 'Aujourd’hui à l’instant' }
          : { ...step, current: false }
      )
    }));
    setActionNotice('Intervention validée avec succès ! Le client Alexandre Mercier a été notifié pour procéder au règlement et libérer le séquestre.');
  };

  const handleResetForTesting = () => {
    try {
      localStorage.removeItem('homecare_booking_status_bk-9182');
    } catch {}
    setBooking((prev) => ({
      ...prev,
      status: 'in_progress',
      timeline: prev.timeline.map((step) =>
        step.status === 'in_progress'
          ? { ...step, completed: true, current: true }
          : step.status === 'completed'
          ? { ...step, completed: false, current: false, timestamp: 'En attente' }
          : step
      )
    }));
    setActionNotice('Statut réinitialisé à "En cours" pour simulation.');
  };

  const handleCancelBooking = () => {
    if (window.confirm('Êtes-vous sûr de vouloir annuler cette intervention ?')) {
      try {
        localStorage.setItem('homecare_booking_status_bk-9182', 'cancelled');
      } catch {}
      setBooking((prev) => ({
        ...prev,
        status: 'cancelled',
        timeline: [
          ...prev.timeline,
          {
            status: 'cancelled',
            title: 'Intervention Annulée',
            timestamp: 'Aujourd’hui',
            description: 'La réservation a été annulée.',
            completed: true,
            current: true
          }
        ]
      }));
      setActionNotice('La réservation a bien été annulée.');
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

  return (
    <div className="hc-bdetails-page">
      <div className="hc-bdetails-container">
        {/* Top Header */}
        <div className="hc-bdetails-top-bar">
          <div className="hc-bdetails-title-row">
            <button
              type="button"
              className="hc-back-link"
              onClick={() => navigate(isProvider ? '/provider/planning' : '/bookings')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, font: 'inherit', display: 'inline-flex', alignItems: 'center' }}
            >
              ← {isProvider ? 'Retour à mon planning' : 'Retour à mes réservations'}
            </button>
            <div className="hc-ref-wrapper">
              <h1 className="hc-bdetails-title">Réservation #{booking.referenceNumber}</h1>
              {getStatusBadge(booking.status)}
            </div>
            <span className="hc-bdetails-date-created">Demande initiée le {booking.createdAt}</span>
          </div>

          <div className="hc-bdetails-quick-actions">
            {isProvider ? (
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address)}`}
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
                onClick={() => navigate(`/tracking/${booking.referenceNumber}`)}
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
              onClick={() => alert(`Numéro : ${isProvider ? booking.client.phone : booking.provider.phone}`)}
            >
              📞 {isProvider ? 'Appeler Client' : 'Appeler Pro'}
            </button>

            {/* Provider validation button: only provider can validate work completion */}
            {isProvider && booking.status === 'in_progress' && (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700 }}
                onClick={handleConfirmCompletion}
              >
                ✓ Valider la fin d'intervention
              </button>
            )}

            {/* Client payment button: appears ONLY for client AFTER provider completes work */}
            {!isProvider && booking.status === 'completed' && (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700, animation: 'pulse 2s infinite' }}
                onClick={() => navigate(`/payment/${booking.referenceNumber}`)}
              >
                💳 Payer maintenant ({booking.pricing.total.toFixed(2)} €)
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div className="hc-alert hc-alert-success hc-notice-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span>✓</span> {actionNotice}
            </div>
            <button
              type="button"
              onClick={handleResetForTesting}
              style={{ background: 'none', border: '1px solid currentColor', borderRadius: '4px', padding: '2px 8px', fontSize: '0.75rem', cursor: 'pointer', color: 'inherit' }}
              title="Réinitialiser pour re-tester"
            >
              Réinitialiser statut
            </button>
          </div>
        )}

        {/* Highlighted Banner for Client when status is completed */}
        {!isProvider && booking.status === 'completed' && (
          <div style={{
            background: '#ECFDF5',
            border: '2px solid #10B981',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            flexWrap: 'wrap'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span style={{ fontSize: '2rem' }}>🎉</span>
              <div>
                <strong style={{ fontSize: '1.05rem', color: '#065F46', display: 'block' }}>
                  Mission validée par l'artisan Laurent Moreau !
                </strong>
                <span style={{ color: '#047857', fontSize: '0.9rem' }}>
                  Les travaux sont terminés. Veuillez procéder au règlement de <strong>{booking.pricing.total.toFixed(2)} €</strong> pour débloquer les fonds sous séquestre.
                </span>
              </div>
            </div>
            <button
              type="button"
              className="hc-btn hc-btn-primary"
              style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700, padding: '12px 20px' }}
              onClick={() => navigate(`/payment/${booking.referenceNumber}`)}
            >
              💳 Procéder au paiement sécurisé →
            </button>
          </div>
        )}

        {/* Highlighted Banner for Provider when status is completed */}
        {isProvider && booking.status === 'completed' && (
          <div style={{
            background: '#EFF6FF',
            border: '2px solid #3B82F6',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px'
          }}>
            <span style={{ fontSize: '2rem' }}>⏳</span>
            <div>
              <strong style={{ fontSize: '1.05rem', color: '#1E40AF', display: 'block' }}>
                Fin de mission déclarée — En attente du règlement client
              </strong>
              <span style={{ color: '#1D4ED8', fontSize: '0.9rem' }}>
                Votre validation a été notifiée à Alexandre Mercier. Dès qu'il valide le paiement sous séquestre, vos <strong>{(booking.pricing.total - booking.pricing.platformFee).toFixed(2)} €</strong> nets seront versés sur votre compte.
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
                  <span className="hc-pin-label">{isProvider ? `${booking.client.name}` : 'Votre domicile'}</span>
                </div>

                {/* Provider Pin */}
                <div className="hc-map-pin provider-pin" title={isProvider ? 'Votre véhicule' : 'Position de l\'artisan'}>
                  <span className="hc-pin-icon">🚐</span>
                  <span className="hc-pin-label">{isProvider ? 'Votre position (En route)' : `${booking.provider.name} (En route)`}</span>
                </div>

                <div className="hc-map-footer-info">
                  <span className="hc-map-dist">📍 Distance : {booking.provider.distance}</span>
                  <span className="hc-map-eta">⏱️ Arrivée estimée : 10 min</span>
                </div>
              </div>
            </div>

            {/* Service & Intervention Details */}
            <div className="hc-panel hc-service-details-panel">
              <h2 className="hc-panel-heading">Détails de la mission</h2>

              <div className="hc-details-list">
                <div className="hc-detail-item">
                  <span className="hc-detail-icon">{booking.serviceIcon}</span>
                  <div>
                    <div className="hc-detail-label">Catégorie</div>
                    <div className="hc-detail-value">{booking.serviceCategory}</div>
                  </div>
                </div>

                <div className="hc-detail-item">
                  <span className="hc-detail-icon">📅</span>
                  <div>
                    <div className="hc-detail-label">Créneau prévu</div>
                    <div className="hc-detail-value">{booking.scheduledDate} ({booking.scheduledTime})</div>
                  </div>
                </div>

                <div className="hc-detail-item">
                  <span className="hc-detail-icon">📍</span>
                  <div>
                    <div className="hc-detail-label">Adresse d'intervention</div>
                    <div className="hc-detail-value">{booking.address}</div>
                    <div className="hc-detail-sub">{booking.notes}</div>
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
                  <div className="hc-prov-compact-avatar" style={{ background: '#E0E7FF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
                    👤
                  </div>
                  <div>
                    <h3 className="hc-prov-compact-name">{booking.client.name}</h3>
                    <div className="hc-prov-compact-title">Client vérifié HomeCare</div>
                    <div style={{ fontSize: '0.85rem', color: '#4B5563', marginTop: '4px' }}>
                      📞 {booking.client.phone}
                    </div>
                  </div>
                </div>

                <div style={{ margin: '14px 0', padding: '10px 12px', background: '#F8FAFC', borderRadius: '8px', fontSize: '0.82rem', color: '#4B5563', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontWeight: 600, color: '#1E293B', marginBottom: '4px' }}>📍 Adresse du chantier :</div>
                  <div>{booking.client.address}</div>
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
                    href={`tel:${booking.client.phone}`}
                    className="hc-btn hc-btn-secondary hc-w-full"
                    style={{ textAlign: 'center', textDecoration: 'none' }}
                  >
                    📞 Appeler {booking.client.name.split(' ')[0]}
                  </a>
                </div>
              </div>
            ) : (
              /* CLIENT VIEW: Provider Card */
              <div className="hc-panel hc-prov-card-compact">
                <span className="hc-prov-compact-badge">Votre intervenant</span>
                <div className="hc-prov-compact-header">
                  <div className="hc-prov-compact-avatar">
                    {booking.provider.avatarUrl}
                  </div>
                  <div>
                    <h3 className="hc-prov-compact-name">{booking.provider.name}</h3>
                    <div className="hc-prov-compact-title">{booking.provider.title}</div>
                    <div className="hc-prov-compact-rating">
                      ★ {booking.provider.rating} ({booking.provider.reviewsCount} avis)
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
                  <button
                    type="button"
                    className="hc-btn hc-btn-secondary hc-w-full"
                    onClick={() => navigate(`/provider/${booking.provider.id}`)}
                  >
                    Consulter le profil complet
                  </button>
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="hc-panel hc-pricing-breakdown-card">
              <h3 className="hc-panel-heading">{isProvider ? 'Rémunération de la mission' : 'Détail financier'}</h3>

              <div className="hc-price-rows">
                <div className="hc-p-row">
                  <span>{isProvider ? 'Tarif horaire convenu' : 'Forfait de base artisan (1h)'}</span>
                  <span>{booking.pricing.basePrice.toFixed(2)} €</span>
                </div>
                {booking.pricing.urgencyFee > 0 && (
                  <div className="hc-p-row">
                    <span>Majoration Urgence Prioritaire</span>
                    <span>+{booking.pricing.urgencyFee.toFixed(2)} €</span>
                  </div>
                )}
                <div className="hc-p-row">
                  <span>{isProvider ? 'Commission plateforme HomeCare' : 'Frais de protection & séquestre'}</span>
                  <span>{isProvider ? `-${booking.pricing.platformFee.toFixed(2)} €` : `${booking.pricing.platformFee.toFixed(2)} €`}</span>
                </div>

                <div className="hc-price-hr"></div>

                <div className="hc-p-row total">
                  <span>{isProvider ? 'Votre gain net garanti' : 'Total Garanti TTC'}</span>
                  <span className="hc-total-val" style={{ color: isProvider ? '#059669' : '#2563EB' }}>
                    {isProvider
                      ? `${(booking.pricing.total - booking.pricing.platformFee).toFixed(2)} €`
                      : `${booking.pricing.total.toFixed(2)} €`}
                  </span>
                </div>
              </div>

              <div className="hc-escrow-badge" style={isProvider ? { background: '#ECFDF5', border: '1px solid #D1FAE5' } : undefined}>
                <span className="hc-escrow-icon">🛡️</span>
                <div className="hc-escrow-text" style={isProvider ? { color: '#065F46' } : undefined}>
                  <strong>{isProvider ? 'Garantie de paiement :' : 'Paiement sous séquestre :'}</strong>{' '}
                  {isProvider
                    ? 'Les fonds du client sont sécurisés par HomeCare et versés directement dès validation de fin de mission.'
                    : 'Les fonds restent protégés par HomeCare jusqu’à la confirmation de fin de mission.'}
                </div>
              </div>

              {/* CLIENT PAYMENT CTA CARD: When status is completed */}
              {!isProvider && booking.status === 'completed' && (
                <div style={{ marginTop: '16px', padding: '14px', background: '#ECFDF5', border: '1.5px solid #10B981', borderRadius: '10px' }}>
                  <div style={{ fontWeight: 700, color: '#065F46', marginBottom: '6px' }}>
                    💳 Règlement en attente
                  </div>
                  <p style={{ margin: '0 0 12px 0', fontSize: '0.85rem', color: '#047857', lineHeight: 1.4 }}>
                    Cliquez ci-dessous pour régler et débloquer les fonds de l'artisan.
                  </p>
                  <button
                    type="button"
                    className="hc-btn hc-btn-primary hc-w-full"
                    style={{ background: '#059669', borderColor: '#059669', color: '#fff', fontWeight: 700, padding: '12px' }}
                    onClick={() => navigate(`/payment/${booking.referenceNumber}`)}
                  >
                    Payer maintenant ({booking.pricing.total.toFixed(2)} €) →
                  </button>
                </div>
              )}

              {/* Cancellation button: only available before completion and for client */}
              {!isProvider && booking.status !== 'cancelled' && booking.status !== 'completed' && (
                <button
                  type="button"
                  className="hc-btn-cancel-link"
                  onClick={handleCancelBooking}
                >
                  Annuler cette réservation
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Chat Drawer / Modal Shortcut */}
        {showChatModal && (
          <div className="hc-chat-modal-backdrop">
            <div className="hc-chat-modal">
              <div className="hc-chat-header">
                <div className="hc-chat-header-user">
                  <span className="hc-chat-avatar">
                    {isProvider ? '👤' : booking.provider.avatarUrl}
                  </span>
                  <div>
                    <div className="hc-chat-user-name">
                      {isProvider ? `${booking.client.name} (Client)` : `${booking.provider.name} (Artisan)`}
                    </div>
                    <div className="hc-chat-user-status">En ligne • Répond rapidement</div>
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
                {chatMessages.map((msg, i) => {
                  const isMe = isProvider ? msg.sender === 'provider' : msg.sender === 'user';
                  return (
                    <div key={i} className={`hc-chat-bubble-row ${isMe ? 'user' : 'provider'}`}>
                      <div className="hc-chat-bubble">
                        <p className="hc-chat-text">{msg.text}</p>
                        <span className="hc-chat-timestamp">{msg.time}</span>
                      </div>
                    </div>
                  );
                })}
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
