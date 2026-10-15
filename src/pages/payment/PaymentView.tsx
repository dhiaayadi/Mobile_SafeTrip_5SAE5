import React, { useState } from 'react';
import type { Booking, PaymentMethodType } from '../../types';
import './PaymentView.css';

export const PaymentView: React.FC = () => {
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodType>('credit_card');
  const [cardNumber, setCardNumber] = useState<string>('4532 •••• •••• 8842');
  const [cardHolder, setCardHolder] = useState<string>('THOMAS MARTIN');
  const [cardExpiry, setCardExpiry] = useState<string>('08/28');
  const [cardCvv, setCardCvv] = useState<string>('•••');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState<boolean>(false);

  // Mock booking to pay
  const booking: Booking = {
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
    status: 'pending',
    amount: 85.0,
    commission: 8.5,
    total: 93.5,
    durationHours: 1.5,
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let val = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
    if (val.length <= 19) {
      setCardNumber(val);
    }
  };

  const handleProcessPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      setIsPaidSuccess(true);
    }, 2000);
  };

  return (
    <div className="payment-view-container">
      <h1 className="payment-page-title">Paiement Sécurisé</h1>

      {isPaidSuccess ? (
        <div className="payment-methods-card payment-success-card">
          <div className="success-check-icon">✓</div>
          <h2>Paiement validé avec succès !</h2>
          <p style={{ color: '#4B5563', maxWidth: '500px', margin: '0 auto 24px auto' }}>
            Votre montant de <strong>{booking.total.toFixed(2)} €</strong> a été placé sous séquestre
            bancaire sécurisé. Le prestataire a été notifié de la confirmation de votre créneau.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              className="pay-submit-btn"
              style={{ padding: '12px 24px' }}
              onClick={() => alert('Navigation vers la page de suivi en temps réel...')}
            >
              📍 Suivre mon prestataire
            </button>
            <button
              className="pay-submit-btn"
              style={{ background: '#E5E7EB', color: '#374151', padding: '12px 24px' }}
              onClick={() => setIsPaidSuccess(false)}
            >
              Voir le récapitulatif
            </button>
          </div>
        </div>
      ) : (
        <div className="payment-grid">
          {/* Left Column: Payment Methods & Inputs */}
          <div>
            <div className="payment-methods-card">
              <div className="section-subtitle">1. Choisissez votre mode de paiement</div>

              <div className="methods-selector-grid">
                <div
                  className={`method-choice-card ${selectedMethod === 'credit_card' ? 'selected' : ''}`}
                  onClick={() => setSelectedMethod('credit_card')}
                >
                  <div className="method-icon">💳</div>
                  <div className="method-name">Carte Bancaire</div>
                  <div className="method-desc">Visa, Mastercard, CB</div>
                </div>

                <div
                  className={`method-choice-card ${selectedMethod === 'paypal' ? 'selected' : ''}`}
                  onClick={() => setSelectedMethod('paypal')}
                >
                  <div className="method-icon">🅿️</div>
                  <div className="method-name">PayPal</div>
                  <div className="method-desc">Paiement en 1 clic</div>
                </div>

                <div
                  className={`method-choice-card ${selectedMethod === 'mobile_money' ? 'selected' : ''}`}
                  onClick={() => setSelectedMethod('mobile_money')}
                >
                  <div className="method-icon">📱</div>
                  <div className="method-name">Mobile Money</div>
                  <div className="method-desc">Apple Pay / Virement</div>
                </div>
              </div>

              {selectedMethod === 'credit_card' && (
                <div>
                  {/* Visual Card Preview */}
                  <div className="card-visual-preview">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div className="card-chip"></div>
                      <span style={{ fontWeight: 800, letterSpacing: '1px' }}>CB VISA</span>
                    </div>
                    <div className="card-number-display">{cardNumber || '•••• •••• •••• ••••'}</div>
                    <div className="card-footer-display">
                      <div>
                        <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', opacity: 0.8 }}>
                          Titulaire
                        </div>
                        <div className="card-holder-name">{cardHolder || 'NOM ET PRENOM'}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', opacity: 0.8 }}>
                          Expire fin
                        </div>
                        <div className="card-expiry-display">{cardExpiry || 'MM/AA'}</div>
                      </div>
                    </div>
                  </div>

                  {/* Form */}
                  <form className="credit-card-form" onSubmit={handleProcessPayment}>
                    <div className="form-group">
                      <label>Numéro de carte</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="4532 0000 0000 0000"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Nom complet du titulaire</label>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="THOMAS MARTIN"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                        required
                      />
                    </div>

                    <div className="form-row-dual">
                      <div className="form-group">
                        <label>Date d'expiration</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="MM/AA"
                          maxLength={5}
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Cryptogramme (CVV)</label>
                        <input
                          type="password"
                          className="form-input"
                          placeholder="123"
                          maxLength={4}
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </form>
                </div>
              )}

              {selectedMethod === 'paypal' && (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <p style={{ color: '#4B5563', marginBottom: '16px' }}>
                    Vous serez redirigé vers l'interface sécurisée PayPal pour finaliser votre
                    autorisation de paiement.
                  </p>
                  <button
                    className="pay-submit-btn"
                    style={{ background: '#0070BA', margin: '0 auto', width: '100%' }}
                    onClick={handleProcessPayment}
                  >
                    Payer avec PayPal
                  </button>
                </div>
              )}

              {selectedMethod === 'mobile_money' && (
                <div style={{ padding: '24px 0', textAlign: 'center' }}>
                  <p style={{ color: '#4B5563', marginBottom: '16px' }}>
                    Validez votre paiement instantanément avec Apple Pay ou par virement bancaire
                    instantané sécurisé.
                  </p>
                  <button
                    className="pay-submit-btn"
                    style={{ background: '#000000', margin: '0 auto', width: '100%' }}
                    onClick={handleProcessPayment}
                  >
                    🍎 Continuer avec Apple Pay
                  </button>
                </div>
              )}

              {/* Escrow Explanation */}
              <div className="escrow-info-box">
                <div className="escrow-icon">🛡️</div>
                <div>
                  <div className="escrow-title">Paiement protégé par séquestre bancaire</div>
                  <p className="escrow-text">
                    Votre carte est débitée immédiatement, mais les fonds restent sécurisés sur un
                    compte séquestre neutre. Ils ne sont versés à <strong>{booking.providerName}</strong>{' '}
                    qu'une fois la prestation accomplie et validée par vos soins.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Pay Action */}
          <div>
            <div className="order-summary-card">
              <div className="summary-header">
                <h3>Récapitulatif de la commande</h3>
                <div style={{ fontSize: '0.85rem', color: '#6B7280' }}>
                  Réf: {booking.id}
                </div>
              </div>

              <div className="summary-booking-details">
                <div className="detail-item-row">
                  <span className="detail-label">Service</span>
                  <span className="detail-val">{booking.serviceTitle}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Prestataire</span>
                  <span className="detail-val">{booking.providerName}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Date & Heure</span>
                  <span className="detail-val">{booking.date} à {booking.time}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Durée estimée</span>
                  <span className="detail-val">{booking.durationHours} heure(s)</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Adresse</span>
                  <span className="detail-val" style={{ maxWidth: '200px' }}>{booking.address}</span>
                </div>
              </div>

              {/* Pricing Breakdown */}
              <div className="pricing-breakdown">
                <div className="breakdown-row">
                  <span>Tarif de la prestation</span>
                  <span>{booking.amount.toFixed(2)} €</span>
                </div>
                <div className="breakdown-row">
                  <span>Frais de service HomeCare</span>
                  <span>{booking.commission.toFixed(2)} €</span>
                </div>
                <div className="breakdown-row" style={{ fontSize: '0.8rem', color: '#9CA3AF' }}>
                  <span>TVA (20% incluse)</span>
                  <span>{(booking.total * 0.2).toFixed(2)} €</span>
                </div>
                <div className="breakdown-row total-row">
                  <span>Total à payer</span>
                  <span style={{ color: '#2563EB' }}>{booking.total.toFixed(2)} €</span>
                </div>
              </div>

              {/* Action Button */}
              <button
                className="pay-submit-btn"
                disabled={isProcessing}
                onClick={handleProcessPayment}
              >
                {isProcessing ? (
                  <span>⏳ Sécurisation des fonds...</span>
                ) : (
                  <span>🔒 Payer {booking.total.toFixed(2)} €</span>
                )}
              </button>

              {/* Trust Badges */}
              <div className="trust-badges-grid">
                <div className="trust-badge-item">
                  <span>🔒</span>
                  <span>Chiffrement SSL 256-bit</span>
                </div>
                <div className="trust-badge-item">
                  <span>✅</span>
                  <span>Norme PCI-DSS Niv 1</span>
                </div>
                <div className="trust-badge-item">
                  <span>🛡️</span>
                  <span>Séquestre garanti</span>
                </div>
                <div className="trust-badge-item">
                  <span>🔄</span>
                  <span>Remboursement garanti</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentView;
