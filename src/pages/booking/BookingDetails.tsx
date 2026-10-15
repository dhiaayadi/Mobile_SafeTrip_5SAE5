import React, { useState } from 'react';
import './BookingDetails.css';
import type { Booking, BookingStatus } from '../../types';

export const BookingDetails: React.FC = () => {
  const [booking, setBooking] = useState<Booking>({
    id: 'bk-9182',
    referenceNumber: 'HC-2024-9182',
    status: 'in_progress',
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
        current: true
      },
      {
        status: 'completed',
        title: 'Intervention terminée',
        timestamp: 'En attente',
        description: 'Validation de la fin des travaux et déblocage du paiement.',
        completed: false
      }
    ]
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
      { sender: 'user', text: newMsg.trim(), time: 'À l’instant' }
    ]);
    setNewMsg('');
  };

  const handleConfirmCompletion = () => {
    setBooking((prev) => ({
      ...prev,
      status: 'completed',
      timeline: prev.timeline.map((step) =>
        step.status === 'completed'
          ? { ...step, completed: true, current: true, timestamp: 'Aujourd’hui à l’instant' }
          : { ...step, current: false }
      )
    }));
    setActionNotice('Intervention marquée comme terminée ! Merci de votre confiance.');
  };

  const handleCancelBooking = () => {
    if (window.confirm('Êtes-vous sûr de vouloir annuler cette intervention ?')) {
      setBooking((prev) => ({
        ...prev,
        status: 'cancelled',
        timeline: [
          ...prev.timeline,
          {
            status: 'cancelled',
            title: 'Intervention Annulée',
            timestamp: 'Aujourd’hui',
            description: 'La réservation a été annulée par le client.',
            completed: true,
            current: true
          }
        ]
      }));
      setActionNotice('Votre réservation a bien été annulée sans frais.');
    }
  };

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'in_progress':
        return <span className="hc-badge-status in-progress">⚡ En cours</span>;
      case 'confirmed':
        return <span className="hc-badge-status confirmed">✓ Confirmée</span>;
      case 'completed':
        return <span className="hc-badge-status completed">🎉 Terminée</span>;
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
            <a href="/bookings" className="hc-back-link">
              ← Retour aux réservations
            </a>
            <div className="hc-ref-wrapper">
              <h1 className="hc-bdetails-title">Réservation #{booking.referenceNumber}</h1>
              {getStatusBadge(booking.status)}
            </div>
            <span className="hc-bdetails-date-created">Demande initiée le {booking.createdAt}</span>
          </div>

          <div className="hc-bdetails-quick-actions">
            <button
              type="button"
              className="hc-btn hc-btn-secondary"
              onClick={() => setShowChatModal(true)}
            >
              💬 Chat Direct
            </button>
            <button
              type="button"
              className="hc-btn hc-btn-secondary"
              onClick={() => alert(`Numéro de téléphone de ${booking.provider.name} : ${booking.provider.phone}`)}
            >
              📞 Appeler
            </button>
            {booking.status === 'in_progress' && (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={handleConfirmCompletion}
              >
                Confirmer l'achèvement ✓
              </button>
            )}
          </div>
        </div>

        {actionNotice && (
          <div className="hc-alert hc-alert-success hc-notice-banner">
            <span>✓</span> {actionNotice}
          </div>
        )}

        {/* Main Grid */}
        <div className="hc-bdetails-grid">
          {/* Left Column: Timeline & Map */}
          <div className="hc-bdetails-main">
            {/* Timeline Section */}
            <div className="hc-panel hc-timeline-panel">
              <h2 className="hc-panel-heading">Suivi en direct de l'intervention</h2>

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
                <div className="hc-map-pin client-pin" title="Votre domicile">
                  <span className="hc-pin-icon">🏠</span>
                  <span className="hc-pin-label">Votre domicile</span>
                </div>

                {/* Provider Pin */}
                <div className="hc-map-pin provider-pin" title="Position de l'artisan">
                  <span className="hc-pin-icon">🚐</span>
                  <span className="hc-pin-label">Laurent M. (En route)</span>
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

          {/* Right Column: Provider & Pricing */}
          <div className="hc-bdetails-sidebar">
            {/* Provider Card */}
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
                <a
                  href="/provider/profile"
                  className="hc-btn hc-btn-secondary hc-w-full"
                >
                  Consulter le profil complet
                </a>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="hc-panel hc-pricing-breakdown-card">
              <h3 className="hc-panel-heading">Détail financier</h3>

              <div className="hc-price-rows">
                <div className="hc-p-row">
                  <span>Forfait de base artisan (1h)</span>
                  <span>{booking.pricing.basePrice.toFixed(2)} €</span>
                </div>
                {booking.pricing.urgencyFee > 0 && (
                  <div className="hc-p-row">
                    <span>Majoration Urgence Prioritaire</span>
                    <span>+{booking.pricing.urgencyFee.toFixed(2)} €</span>
                  </div>
                )}
                <div className="hc-p-row">
                  <span>Frais de protection & séquestre</span>
                  <span>{booking.pricing.platformFee.toFixed(2)} €</span>
                </div>

                <div className="hc-price-hr"></div>

                <div className="hc-p-row total">
                  <span>Total Garanti TTC</span>
                  <span className="hc-total-val">{booking.pricing.total.toFixed(2)} €</span>
                </div>
              </div>

              <div className="hc-escrow-badge">
                <span className="hc-escrow-icon">🛡️</span>
                <div className="hc-escrow-text">
                  <strong>Paiement sous séquestre :</strong> Les fonds restent protégés par HomeCare jusqu'à la fin de la mission.
                </div>
              </div>

              {booking.status !== 'cancelled' && booking.status !== 'completed' && (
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
                  <span className="hc-chat-avatar">{booking.provider.avatarUrl}</span>
                  <div>
                    <div className="hc-chat-user-name">{booking.provider.name}</div>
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
                {chatMessages.map((msg, i) => (
                  <div key={i} className={`hc-chat-bubble-row ${msg.sender}`}>
                    <div className="hc-chat-bubble">
                      <p className="hc-chat-text">{msg.text}</p>
                      <span className="hc-chat-timestamp">{msg.time}</span>
                    </div>
                  </div>
                ))}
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
