import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './ReviewForm.css';

interface ProviderInfo {
  id?: string | null;
  name: string;
  title: string;
  avatar: string;
}

interface ExistingReview {
  id: string;
  rating: number;
  punctualityRating?: number;
  qualityRating?: number;
  friendlinessRating?: number;
  comment?: string;
  recommend?: boolean;
  photos?: string[];
  createdAt?: string;
}

interface BookingReviewInfo {
  bookingId: string;
  reference: string;
  serviceCategory: string;
  description?: string;
  date: string;
  amountPaid: number;
  paymentStatus: string;
  bookingStatus: string;
  dejaNote: boolean;
  provider: ProviderInfo;
  existingReview?: ExistingReview;
}

export const ReviewForm: React.FC = () => {
  const { bookingId } = useParams<{ bookingId?: string }>();
  const navigate = useNavigate();
  const activeRef = (!bookingId || bookingId === '1') ? 'HC-2026-8942' : bookingId;

  // États de chargement et données réservation
  const [loading, setLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [bookingData, setBookingData] = useState<BookingReviewInfo | null>(null);

  // États du formulaire d'avis
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [punctualityRating, setPunctualityRating] = useState<number>(5);
  const [qualityRating, setQualityRating] = useState<number>(5);
  const [friendlinessRating, setFriendlinessRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [recommend, setRecommend] = useState<boolean>(true);

  // Photos réelles
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  // États de soumission
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // 1. Chargement des informations de la réservation depuis l'API
  useEffect(() => {
    let isMounted = true;

    const loadReviewInfo = async () => {
      try {
        setLoading(true);
        setFetchError(null);

        const token = localStorage.getItem('homecare_token');
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`/api/reviews/booking/${encodeURIComponent(activeRef)}`, { headers });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || 'Impossible de charger les données de la réservation.');
        }

        const data: BookingReviewInfo = await res.json();
        if (!isMounted) return;
        setBookingData(data);
      } catch (err: any) {
        if (!isMounted) return;
        setFetchError(err.message || 'Une erreur est survenue lors de la récupération des informations.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadReviewInfo();

    return () => {
      isMounted = false;
    };
  }, [activeRef]);

  // Libellé de sentiment selon la note
  const getRatingLabel = (score: number) => {
    switch (score) {
      case 1:
        return 'Très insatisfait 😞';
      case 2:
        return 'Peu satisfait 😐';
      case 3:
        return 'Correct / Conforme 🙂';
      case 4:
        return 'Très satisfait ! 😊';
      case 5:
        return 'Excellent travail, parfait ! 🌟';
      default:
        return '';
    }
  };

  // Gestion de la sélection des photos réelles (max 5)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files = Array.from(e.target.files);

    const remainingSlots = 5 - selectedFiles.length;
    if (remainingSlots <= 0) {
      alert('Vous avez déjà atteint le maximum de 5 photos.');
      return;
    }

    const newFiles = files.slice(0, remainingSlots);
    const newPreviews = newFiles.map((file) => URL.createObjectURL(file));

    setSelectedFiles((prev) => [...prev, ...newFiles]);
    setPreviewUrls((prev) => [...prev, ...newPreviews]);

    // Reset input
    e.target.value = '';
  };

  const handleRemovePhoto = (index: number) => {
    URL.revokeObjectURL(previewUrls[index]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== index));
  };

  // 2. Soumission du formulaire d'évaluation avec FormData (multipart/form-data)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!bookingData) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.append('bookingRef', bookingData.reference);
      formData.append('rating', rating.toString());
      formData.append('punctualityRating', punctualityRating.toString());
      formData.append('qualityRating', qualityRating.toString());
      formData.append('friendlinessRating', friendlinessRating.toString());
      formData.append('comment', comment.trim());
      formData.append('recommend', recommend ? 'true' : 'false');

      // Ajout des fichiers photos (max 5)
      selectedFiles.forEach((file) => {
        formData.append('photos', file);
      });

      const token = localStorage.getItem('homecare_token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error || "Erreur lors de l'enregistrement de votre avis.");
      }

      setIsSubmitted(true);
    } catch (err: any) {
      setSubmitError(err.message || 'Une erreur est survenue lors de la publication.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // État de chargement initial
  if (loading) {
    return (
      <div className="review-form-container">
        <div className="review-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <div className="review-spinner" style={{ fontSize: '2rem', marginBottom: '16px' }}>⏳</div>
          <h3>Chargement de votre réservation...</h3>
          <p style={{ color: '#6B7280' }}>Récupération des données certifiées en base de données.</p>
        </div>
      </div>
    );
  }

  // Erreur de chargement
  if (fetchError || !bookingData) {
    return (
      <div className="review-form-container">
        <div className="review-card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>⚠️</div>
          <h3 style={{ color: '#DC2626' }}>Impossible de charger la réservation</h3>
          <p style={{ color: '#4B5563', maxWidth: '440px', margin: '0 auto 24px auto' }}>
            {fetchError || 'Réservation introuvable pour la référence demandée.'}
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="submit-review-btn" style={{ maxWidth: '200px' }} onClick={() => window.location.reload()}>
              🔄 Réessayer
            </button>
            <button className="submit-review-btn" style={{ maxWidth: '200px', background: '#4B5563' }} onClick={() => navigate('/bookings')}>
              📅 Mes réservations
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Cas où l'avis a déjà été soumis : Message à la place du formulaire
  if (bookingData.dejaNote && bookingData.existingReview) {
    const rev = bookingData.existingReview;
    return (
      <div className="review-form-container">
        <div className="review-card">
          {/* En-tête réservation certifiée */}
          <div className="review-booking-summary">
            <div className="review-summary-left">
              <img
                src={bookingData.provider.avatar}
                alt={bookingData.provider.name}
                className="review-prov-avatar"
              />
              <div>
                <div className="review-summary-service">{bookingData.serviceCategory}</div>
                <div className="review-summary-provider">
                  Prestation réalisée par <strong>{bookingData.provider.name}</strong> ({bookingData.provider.title})
                </div>
              </div>
            </div>
            <div className="review-summary-meta">
              <div>{bookingData.date}</div>
              <div style={{ fontWeight: 700, color: '#2563EB' }}>
                {bookingData.amountPaid.toFixed(2)} € réglés
              </div>
            </div>
          </div>

          <div className="already-reviewed-banner" style={{
            background: '#F0FDF4',
            border: '1px solid #BBF7D0',
            borderRadius: '12px',
            padding: '24px',
            textAlign: 'center',
            marginBottom: '24px'
          }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>✅</div>
            <h3 style={{ color: '#166534', margin: '0 0 8px 0' }}>
              Vous avez déjà évalué cette intervention
            </h3>
            <p style={{ color: '#15803D', margin: 0, fontSize: '0.95rem' }}>
              Votre retour d'expérience est certifié et visible sur le profil de <strong>{bookingData.provider.name}</strong>.
            </p>
          </div>

          {/* Récapitulatif de l'avis existant */}
          <div style={{ background: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <div style={{ fontSize: '1.4rem', color: '#F59E0B' }}>
                {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                <span style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', marginLeft: '8px' }}>
                  {rev.rating} / 5
                </span>
              </div>
              <div style={{
                background: rev.recommend ? '#ECFDF5' : '#FEF2F2',
                color: rev.recommend ? '#059669' : '#DC2626',
                padding: '4px 12px',
                borderRadius: '9999px',
                fontSize: '0.85rem',
                fontWeight: 600
              }}>
                {rev.recommend ? '👍 Recommandé' : '👎 Non recommandé'}
              </div>
            </div>

            {/* Sous-critères */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '16px', fontSize: '0.85rem', color: '#4B5563' }}>
              <div><strong>Ponctualité :</strong> {'★'.repeat(rev.punctualityRating || 5)}</div>
              <div><strong>Qualité :</strong> {'★'.repeat(rev.qualityRating || 5)}</div>
              <div><strong>Amabilité :</strong> {'★'.repeat(rev.friendlinessRating || 5)}</div>
            </div>

            {rev.comment && (
              <p style={{ fontStyle: 'italic', color: '#374151', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                « {rev.comment} »
              </p>
            )}

            {rev.photos && rev.photos.length > 0 && (
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {rev.photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt={`Photo avis ${i + 1}`}
                    style={{ width: '70px', height: '70px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #E5E7EB' }}
                  />
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button className="submit-review-btn" style={{ maxWidth: '240px' }} onClick={() => navigate('/reviews')}>
              ⭐ Mes avis
            </button>
            <button className="submit-review-btn" style={{ maxWidth: '240px', background: '#4B5563' }} onClick={() => navigate('/bookings')}>
              📅 Mes réservations
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Succès de soumission
  if (isSubmitted) {
    return (
      <div className="review-form-container">
        <div className="review-card review-submitted-success">
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</div>
          <h2>Merci pour votre évaluation !</h2>
          <p style={{ color: '#4B5563', maxWidth: '480px', margin: '0 auto 24px auto' }}>
            Votre avis a bien été publié sur le profil de <strong>{bookingData.provider.name}</strong>. Vos
            retours contribuent à la qualité et à la confiance sur HomeCare.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <button
              className="submit-review-btn"
              style={{ maxWidth: '240px' }}
              onClick={() => navigate('/reviews')}
            >
              ⭐ Voir mes avis
            </button>
            <button
              className="submit-review-btn"
              style={{ maxWidth: '240px', background: '#4B5563' }}
              onClick={() => navigate('/bookings')}
            >
              📅 Mes réservations
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. Formulaire d'évaluation interactif complet
  return (
    <div className="review-form-container">
      <div className="review-card">
        {/* Résumé certifié de la commande */}
        <div className="review-booking-summary">
          <div className="review-summary-left">
            <img
              src={bookingData.provider.avatar}
              alt={bookingData.provider.name}
              className="review-prov-avatar"
            />
            <div>
              <div className="review-summary-service">{bookingData.serviceCategory}</div>
              <div className="review-summary-provider">
                Prestation réalisée par <strong>{bookingData.provider.name}</strong> ({bookingData.provider.title})
              </div>
            </div>
          </div>
          <div className="review-summary-meta">
            <div>{bookingData.date}</div>
            <div style={{ fontWeight: 700, color: '#2563EB' }}>
              {bookingData.amountPaid.toFixed(2)} € réglés
            </div>
          </div>
        </div>

        {/* Formulaire Body */}
        <form onSubmit={handleSubmit}>
          {/* Note globale principale */}
          <div className="review-rating-block">
            <h2 className="rating-prompt-title">Comment s'est passée votre intervention ?</h2>
            <div className="stars-interactive-row">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  className={`star-interactive-btn ${
                    (hoverRating || rating) >= star ? 'filled' : ''
                  }`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  title={`${star} étoile(s)`}
                >
                  ★
                </button>
              ))}
            </div>
            <div className="rating-sentiment-label">
              {getRatingLabel(hoverRating || rating)}
            </div>
          </div>

          {/* Sous-critères détaillés */}
          <div className="sub-ratings-grid">
            {/* Ponctualité */}
            <div className="sub-rating-item">
              <span className="sub-rating-title">Ponctualité</span>
              <div className="sub-stars-row">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`sub-star-btn ${punctualityRating >= s ? 'filled' : ''}`}
                    onClick={() => setPunctualityRating(s)}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            {/* Qualité */}
            <div className="sub-rating-item">
              <span className="sub-rating-title">Qualité du travail</span>
              <div className="sub-stars-row">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`sub-star-btn ${qualityRating >= s ? 'filled' : ''}`}
                    onClick={() => setQualityRating(s)}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            {/* Amabilité */}
            <div className="sub-rating-item">
              <span className="sub-rating-title">Amabilité & Conseil</span>
              <div className="sub-stars-row">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    type="button"
                    key={s}
                    className={`sub-star-btn ${friendlinessRating >= s ? 'filled' : ''}`}
                    onClick={() => setFriendlinessRating(s)}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Commentaire détaillé (max 600 caractères) */}
          <div className="review-text-section">
            <label className="review-textarea-label">Partagez votre expérience en détail :</label>
            <textarea
              className="review-textarea"
              placeholder="Expliquez ce qui vous a plu : propreté du chantier, rapidité d'exécution, explications fournies..."
              value={comment}
              maxLength={600}
              onChange={(e) => setComment(e.target.value)}
              required
            />
            <div className="char-counter">{comment.length} / 600 caractères</div>
          </div>

          {/* Upload de photos réelles (max 5) */}
          <div className="review-photo-section">
            <div className="photo-section-title">Ajouter des photos du travail réalisé (Optionnel, max 5)</div>
            <div className="photo-section-desc">
              Montrez le résultat final pour valoriser le travail du prestataire.
            </div>

            <div className="photo-preview-grid">
              {previewUrls.map((src, i) => (
                <div key={i} className="photo-thumb-wrap">
                  <img src={src} alt={`Preuve ${i + 1}`} />
                  <button
                    type="button"
                    className="remove-thumb-btn"
                    onClick={() => handleRemovePhoto(i)}
                    title="Supprimer la photo"
                  >
                    ✕
                  </button>
                </div>
              ))}

              {selectedFiles.length < 5 && (
                <label className="add-photo-btn" style={{ cursor: 'pointer' }}>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                  <span style={{ fontSize: '1.4rem' }}>📷</span>
                  <span>+ Ajouter</span>
                </label>
              )}
            </div>
          </div>

          {/* Recommandation Oui / Non */}
          <div className="recommend-section">
            <div className="recommend-title">Recommanderiez-vous ce professionnel ?</div>
            <div className="recommend-options">
              <button
                type="button"
                className={`recommend-pill ${recommend ? 'active-yes' : ''}`}
                onClick={() => setRecommend(true)}
              >
                👍 Oui, absolument
              </button>
              <button
                type="button"
                className={`recommend-pill ${!recommend ? 'active-no' : ''}`}
                onClick={() => setRecommend(false)}
              >
                👎 Non
              </button>
            </div>
          </div>

          {/* Bannière d'erreur */}
          {submitError && (
            <div style={{
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: '8px',
              padding: '12px 16px',
              color: '#B91C1C',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px'
            }}>
              <span>⚠️</span>
              <span>{submitError}</span>
            </div>
          )}

          {/* Bouton de soumission */}
          <button
            type="submit"
            className="submit-review-btn"
            disabled={isSubmitting}
            style={{ opacity: isSubmitting ? 0.7 : 1, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
          >
            {isSubmitting ? '⏳ Envoi de votre évaluation...' : 'Publier mon évaluation'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReviewForm;
