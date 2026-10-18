import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import './PaymentView.css';

// Initialisation du client Stripe avec la clé publique (Mode Test)
const stripePublicKey = import.meta.env.VITE_STRIPE_PK || 'pk_test_51RGkvePV2wWzLdronmx4Y7bjIYVIi4w8yrkkzMuBKyrZVMGRMjEZvkFYiTmM7BLZq30cLBVl22Z1bYCi25mRzDqu00jG4cWZbO';
const stripePromise = loadStripe(stripePublicKey);

interface BookingPaymentSummary {
  bookingId: string;
  reference: string;
  serviceCategory: string;
  description: string;
  providerName: string;
  providerTitle: string;
  scheduledDate: string;
  scheduledTime: string;
  durationHours: number;
  address: string;
  basePrice: number;
  urgencyFee: number;
  platformFee: number;
  totalHT: number;
  tva: number;
  total: number;
  paymentStatus?: string;
  stripePaymentIntentId?: string;
}

/**
 * Sous-composant gérant la soumission du formulaire Stripe officiel
 */
const StripeCheckoutForm: React.FC<{
  summary: BookingPaymentSummary;
}> = ({ summary }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [elementReady, setElementReady] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements || !elementReady) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    try {
      // Redirection après paiement vers /payment/success avec le paramètre de référence
      const returnUrl = `${window.location.origin}/payment/success?ref=${encodeURIComponent(summary.reference)}`;

      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl,
        },
      });

      // Cette ligne n'est atteinte qu'en cas d'erreur immédiate (ex: carte refusée, validation 3DS échouée)
      if (error) {
        if (error.type === 'card_error' || error.type === 'validation_error') {
          setErrorMessage(error.message || 'Erreur lors de la validation de la carte bancaire.');
        } else {
          setErrorMessage(error.message || 'Une erreur inattendue est survenue lors du paiement. Veuillez réessayer.');
        }
      }
    } catch (err: any) {
      console.error('Erreur confirmPayment:', err);
      setErrorMessage(err.message || 'Une erreur inattendue est survenue lors de la communication avec Stripe.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="stripe-payment-form">
      <div className="stripe-element-container">
        <PaymentElement
          id="payment-element"
          options={{ layout: 'tabs' }}
          onReady={() => setElementReady(true)}
          onLoadError={(err) => {
            console.error('Stripe PaymentElement Load Error:', err);
            setErrorMessage('Erreur lors du chargement des champs bancaires Stripe.');
          }}
        />
      </div>

      {errorMessage && (
        <div className="stripe-error-banner" role="alert">
          <span className="error-icon">⚠️</span>
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        id="submit-payment-btn"
        className="pay-submit-btn"
        disabled={isProcessing || !stripe || !elements || !elementReady}
        type="submit"
      >
        {isProcessing ? (
          <span>⏳ Sécurisation des fonds sous séquestre...</span>
        ) : !elementReady ? (
          <span>⏳ Chargement du formulaire sécurisé...</span>
        ) : (
          <span>🔒 Payer {summary.total ? summary.total.toFixed(2) : '0.00'} €</span>
        )}
      </button>
    </form>
  );
};

export const PaymentView: React.FC = () => {
  const navigate = useNavigate();
  const { bookingId } = useParams<{ bookingId?: string }>();
  const activeRef = bookingId || 'HC-2026-8942';

  const [summary, setSummary] = useState<BookingPaymentSummary | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadPaymentData = async () => {
      try {
        setLoading(true);
        setInitError(null);
        const token = localStorage.getItem('homecare_token');
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        // 1. Récupération du récapitulatif certifié depuis le backend
        const summaryRes = await fetch(`/api/payments/booking/${activeRef}`, { headers });
        if (!summaryRes.ok) {
          throw new Error('Impossible de charger les données de la réservation.');
        }
        const summaryData: BookingPaymentSummary = await summaryRes.json();

        if (!isMounted) return;
        setSummary(summaryData);

        // Si la réservation est déjà sous séquestre ou libérée, on informe l'utilisateur
        if (summaryData.paymentStatus === 'held' || summaryData.paymentStatus === 'released') {
          navigate(`/payment/success?ref=${encodeURIComponent(activeRef)}`);
          return;
        }

        // 2. Appel POST /api/payments/intent pour obtenir le clientSecret de Stripe
        const intentRes = await fetch('/api/payments/intent', {
          method: 'POST',
          headers,
          body: JSON.stringify({ reference: activeRef }),
        });

        if (!intentRes.ok) {
          const errData = await intentRes.json().catch(() => ({}));
          throw new Error(errData.error || 'Erreur lors de l’initialisation du paiement Stripe.');
        }

        const intentData = await intentRes.json();
        if (!isMounted) return;
        setClientSecret(intentData.clientSecret);
      } catch (err: any) {
        if (!isMounted) return;
        setInitError(err.message || 'Une erreur est survenue lors de la préparation du paiement.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadPaymentData();

    return () => {
      isMounted = false;
    };
  }, [activeRef, navigate]);

  const elementsOptions = React.useMemo(() => {
    if (!clientSecret) return null;
    return {
      clientSecret,
      appearance: {
        theme: 'stripe' as const,
        variables: {
          colorPrimary: '#2563EB',
          borderRadius: '8px',
        },
      },
    };
  }, [clientSecret]);

  return (
    <div className="payment-view-container">
      <h1 className="payment-page-title">Paiement Sécurisé Stripe</h1>

      {loading ? (
        <div className="payment-loading-box">
          <div className="payment-spinner"></div>
          <p>Connexion sécurisée aux serveurs Stripe et calcul du récapitulatif...</p>
        </div>
      ) : initError ? (
        <div className="payment-error-box">
          <div className="error-icon-big">⚠️</div>
          <h3>Impossible d'initialiser le paiement</h3>
          <p>{initError}</p>
          <div style={{ marginTop: '16px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="pay-submit-btn" style={{ padding: '10px 20px' }} onClick={() => window.location.reload()}>
              🔄 Réessayer
            </button>
            <button className="pay-submit-btn secondary-btn" onClick={() => navigate('/bookings')}>
              📅 Mes réservations
            </button>
          </div>
        </div>
      ) : summary ? (
        <div className="payment-grid">
          {/* Colonne Gauche : Formulaire Stripe & Encart Séquestre */}
          <div>
            <div className="payment-methods-card">
              <div className="section-subtitle">
                <span>Paiement par Carte Bancaire (Sécurisé par Stripe)</span>
              </div>

              {clientSecret && elementsOptions ? (
                <Elements
                  key={clientSecret}
                  stripe={stripePromise}
                  options={elementsOptions}
                >
                  <StripeCheckoutForm summary={summary} />
                </Elements>
              ) : (
                <div style={{ textAlign: 'center', padding: '24px', color: '#6B7280' }}>
                  Chargement de l'interface de paiement sécurisée...
                </div>
              )}

              {/* Encart Séquestre Bancaire */}
              <div className="escrow-info-box">
                <div className="escrow-icon">🛡️</div>
                <div>
                  <div className="escrow-title">Paiement protégé par séquestre bancaire</div>
                  <p className="escrow-text">
                    Votre carte est débitée immédiatement, mais les fonds restent sécurisés sur un
                    compte séquestre neutre. Ils ne sont versés à <strong>{summary.providerName}</strong>{' '}
                    qu'une fois la prestation accomplie et validée par vos soins.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne Droite : Récapitulatif de la commande issu à 100% du backend */}
          <div>
            <div className="order-summary-card">
              <div className="summary-header">
                <h3>Récapitulatif de la commande</h3>
                <div style={{ fontSize: '0.85rem', color: '#6B7280' }}>
                  Réf : <strong>{summary.reference}</strong>
                </div>
              </div>

              <div className="summary-booking-details">
                <div className="detail-item-row">
                  <span className="detail-label">Service</span>
                  <span className="detail-val">{summary.serviceCategory}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Prestataire</span>
                  <span className="detail-val">{summary.providerName}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Date & Heure</span>
                  <span className="detail-val">{summary.scheduledDate} à {summary.scheduledTime}</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Durée estimée</span>
                  <span className="detail-val">{summary.durationHours} heure(s)</span>
                </div>
                <div className="detail-item-row">
                  <span className="detail-label">Adresse</span>
                  <span className="detail-val" style={{ maxWidth: '200px' }}>{summary.address}</span>
                </div>
              </div>

              {/* Ventilation tarifaire calculée côté serveur */}
              <div className="pricing-breakdown">
                <div className="breakdown-row">
                  <span>Tarif de la prestation (HT)</span>
                  <span>{(summary.basePrice ?? 0).toFixed(2)} €</span>
                </div>
                {summary.urgencyFee > 0 && (
                  <div className="breakdown-row">
                    <span>Majoration urgence</span>
                    <span>{summary.urgencyFee.toFixed(2)} €</span>
                  </div>
                )}
                <div className="breakdown-row">
                  <span>Frais de service HomeCare</span>
                  <span>{(summary.platformFee ?? 0).toFixed(2)} €</span>
                </div>
                <div className="breakdown-row" style={{ fontSize: '0.82rem', color: '#6B7280' }}>
                  <span>TVA (20% incluse)</span>
                  <span>{(summary.tva ?? 0).toFixed(2)} €</span>
                </div>
                <div className="breakdown-row total-row">
                  <span>Total à payer</span>
                  <span style={{ color: '#2563EB' }}>{(summary.total ?? 0).toFixed(2)} €</span>
                </div>
              </div>

              {/* Badges de confiance */}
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
      ) : null}
    </div>
  );
};

export default PaymentView;
