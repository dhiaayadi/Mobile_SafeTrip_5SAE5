import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ReviewForm.css';

interface ClientReviewItem {
  id: string;
  bookingId?: string;
  reference?: string;
  providerName?: string;
  providerTitle?: string;
  serviceCategory?: string;
  rating: number;
  punctualityRating?: number;
  qualityRating?: number;
  friendlinessRating?: number;
  comment?: string;
  recommend?: boolean;
  photos?: string[];
  createdAt?: string;
}

export const MyReviews: React.FC = () => {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<ClientReviewItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchMyReviews = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem('homecare_token');
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/reviews/mine', { headers });
        if (!res.ok) {
          throw new Error('Impossible de charger vos avis.');
        }

        const data = await res.json();
        if (!isMounted) return;
        setReviews(Array.isArray(data) ? data : []);
      } catch (err: any) {
        if (!isMounted) return;
        setError(err.message || 'Une erreur est survenue lors de la récupération des avis.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchMyReviews();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="review-form-container">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            ⭐ Mes Avis & Évaluations
          </h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0 0', fontSize: '0.95rem' }}>
            Retrouvez l'ensemble de vos retours d'expérience sur les prestations HomeCare.
          </p>
        </div>
        <button
          className="submit-review-btn"
          style={{ width: 'auto', padding: '10px 20px', fontSize: '0.9rem' }}
          onClick={() => navigate('/bookings')}
        >
          📋 Mes réservations
        </button>
      </div>

      {loading ? (
        <div className="review-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
          <p style={{ color: '#6B7280' }}>Chargement de vos avis certifiés...</p>
        </div>
      ) : error ? (
        <div className="review-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⚠️</div>
          <h3 style={{ color: '#DC2626' }}>Erreur</h3>
          <p style={{ color: '#4B5563' }}>{error}</p>
          <button className="submit-review-btn" style={{ maxWidth: '200px', margin: '16px auto 0 auto' }} onClick={() => window.location.reload()}>
            🔄 Réessayer
          </button>
        </div>
      ) : reviews.length === 0 ? (
        <div className="review-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
          <h3 style={{ color: '#111827', margin: '0 0 8px 0' }}>Aucun avis déposé pour le moment</h3>
          <p style={{ color: '#6B7280', maxWidth: '440px', margin: '0 auto 24px auto' }}>
            Après la réalisation et le règlement d'une prestation, vous pouvez évaluer le travail de votre professionnel.
          </p>
          <button
            className="submit-review-btn"
            style={{ maxWidth: '240px', margin: '0 auto' }}
            onClick={() => navigate('/bookings')}
          >
            Voir mes réservations terminées
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {reviews.map((rev) => (
            <div key={rev.id} className="review-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>
                    {rev.serviceCategory || 'Prestation HomeCare'}
                  </div>
                  <div style={{ fontSize: '0.88rem', color: '#6B7280', marginTop: '2px' }}>
                    Prestataire : <strong>{rev.providerName || 'Laurent Moreau'}</strong> ({rev.providerTitle || 'Professionnel certifié'})
                  </div>
                  {rev.reference && (
                    <div style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: '2px' }}>
                      Réf : {rev.reference}
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.3rem', color: '#F59E0B', fontWeight: 700 }}>
                    {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    <span style={{ fontSize: '0.95rem', color: '#111827', marginLeft: '6px' }}>
                      {rev.rating}/5
                    </span>
                  </div>
                  <div style={{
                    display: 'inline-block',
                    marginTop: '6px',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    background: rev.recommend ? '#ECFDF5' : '#FEF2F2',
                    color: rev.recommend ? '#059669' : '#DC2626'
                  }}>
                    {rev.recommend ? '👍 Recommandé' : '👎 Non recommandé'}
                  </div>
                </div>
              </div>

              {/* Sous-critères */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                gap: '8px',
                background: '#F9FAFB',
                padding: '12px 16px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                color: '#4B5563',
                marginBottom: '16px'
              }}>
                <div>Ponctualité : {'★'.repeat(rev.punctualityRating || 5)}</div>
                <div>Qualité du travail : {'★'.repeat(rev.qualityRating || 5)}</div>
                <div>Amabilité & Conseil : {'★'.repeat(rev.friendlinessRating || 5)}</div>
              </div>

              {/* Commentaire */}
              {rev.comment && (
                <p style={{ color: '#374151', fontSize: '0.95rem', lineHeight: 1.6, margin: '0 0 16px 0' }}>
                  « {rev.comment} »
                </p>
              )}

              {/* Photos */}
              {rev.photos && rev.photos.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {rev.photos.map((src, i) => (
                    <img
                      key={i}
                      src={src}
                      alt={`Photo de réalisation ${i + 1}`}
                      style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E5E7EB' }}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyReviews;
