import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import './PaymentSuccess.css';

interface BookingSummary {
  bookingId: string;
  reference: string;
  serviceCategory: string;
  providerName: string;
  total: number;
  paymentStatus?: string;
  carteMarque?: string;
  last4?: string;
}

export const PaymentSuccess: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const ref = searchParams.get('ref') || 'HC-2026-8942';
  const redirectStatus = searchParams.get('redirect_status'); // 'succeeded', 'processing', 'failed'
  const paymentIntentId = searchParams.get('payment_intent') || '';

  const [summary, setSummary] = useState<BookingSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [status, setStatus] = useState<'success' | 'failed' | 'processing'>('processing');

  useEffect(() => {
    let isMounted = true;

    const checkPaymentStatus = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('homecare_token');
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        // Appel de vérification auprès du backend Spring Boot
        const res = await fetch(`/api/payments/booking/${encodeURIComponent(ref)}`, { headers });
        if (res.ok) {
          const data = await res.json();
          if (!isMounted) return;
          setSummary(data);

          // Si le webhook ou le redirect indique que c'est payé
          if (data.paymentStatus === 'held' || data.paymentStatus === 'released' || redirectStatus === 'succeeded') {
            setStatus('success');
          } else if (redirectStatus === 'failed' || data.paymentStatus === 'failed') {
            setStatus('failed');
          } else {
            // Statut en cours ou validé par Stripe
            setStatus('success');
          }
        } else {
          if (redirectStatus === 'succeeded') {
            setStatus('success');
          } else {
            setStatus('failed');
          }
        }
      } catch (err) {
        if (redirectStatus === 'succeeded') {
          setStatus('success');
        } else {
          setStatus('failed');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    checkPaymentStatus();

    return () => {
      isMounted = false;
    };
  }, [ref, redirectStatus]);

  if (loading) {
    return (
      <div className="payment-success-container">
        <div className="success-card">
          <div className="payment-spinner" style={{ margin: '20px auto' }}></div>
          <h2>Vérification de votre paiement Stripe en cours...</h2>
          <p style={{ color: '#6B7280' }}>Interrogation du statut sécurisé du séquestre.</p>
        </div>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="payment-success-container">
        <div className="success-card">
          <div className="failed-badge-icon">✕</div>
          <h1 className="success-title" style={{ color: '#DC2626' }}>Échec de la transaction</h1>
          <p className="success-desc">
            Le paiement pour la réservation <strong>{ref}</strong> n'a pas pu être validé par votre établissement bancaire ou a été refusé.
          </p>
          <div className="success-actions">
            <button
              className="success-btn primary"
              onClick={() => navigate(`/payment/${encodeURIComponent(ref)}`)}
            >
              🔄 Réessayer le paiement
            </button>
            <button
              className="success-btn secondary"
              onClick={() => navigate('/bookings')}
            >
              📅 Mes réservations
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="payment-success-container">
      <div className="success-card">
        <div className="success-badge-icon">✓</div>
        <h1 className="success-title">Paiement Sécurisé avec Succès !</h1>
        <p className="success-desc">
          Votre règlement a été validé et placé sous <strong>séquestre bancaire neutre</strong>. Les fonds ne seront débloqués pour le professionnel qu'après réalisation de votre prestation et validation de votre part.
        </p>

        <div className="success-summary-box">
          <div className="success-summary-row">
            <span className="label">Référence réservation</span>
            <span className="val">{ref}</span>
          </div>
          {paymentIntentId && (
            <div className="success-summary-row">
              <span className="label">ID Transaction Stripe</span>
              <span className="val" style={{ fontFamily: 'monospace', fontSize: '0.82rem' }}>
                {paymentIntentId}
              </span>
            </div>
          )}
          {summary?.serviceCategory && (
            <div className="success-summary-row">
              <span className="label">Service</span>
              <span className="val">{summary.serviceCategory}</span>
            </div>
          )}
          {summary?.providerName && (
            <div className="success-summary-row">
              <span className="label">Prestataire</span>
              <span className="val">{summary.providerName}</span>
            </div>
          )}
          <div className="success-summary-row">
            <span className="label">Montant sécurisé</span>
            <span className="val" style={{ color: '#2563EB', fontWeight: 800 }}>
              {(summary?.total ?? 0).toFixed(2)} €
            </span>
          </div>
          <div className="success-summary-row">
            <span className="label">Mode de règlement</span>
            <span className="val">
              Carte bancaire (Stripe Escrow {summary?.carteMarque ? `• ${summary.carteMarque.toUpperCase()}` : ''} {summary?.last4 ? `•••• ${summary.last4}` : ''})
            </span>
          </div>
          <div className="success-summary-row">
            <span className="label">Garantie séquestre</span>
            <span className="val" style={{ color: '#059669' }}>
              🛡️ Protégé jusqu'à validation de la mission
            </span>
          </div>
        </div>

        <div className="success-actions">
          <button
            className="success-btn primary"
            onClick={() => navigate('/bookings')}
          >
            📅 Mes réservations
          </button>
          <button
            className="success-btn warning"
            onClick={() => navigate(`/review/${encodeURIComponent(ref)}`)}
          >
            ⭐ Laisser un avis
          </button>
          <button
            className="success-btn secondary"
            onClick={() => navigate(`/booking/${encodeURIComponent(ref)}`)}
          >
            Détails de la réservation
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
