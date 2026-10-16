import React, { useState } from 'react';
import type { Booking } from '../../types';
import './ReviewForm.css';

export const ReviewForm: React.FC = () => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [punctualityRating, setPunctualityRating] = useState<number>(5);
  const [qualityRating, setQualityRating] = useState<number>(5);
  const [friendlinessRating, setFriendlinessRating] = useState<number>(5);
  const [comment, setComment] = useState<string>('');
  const [recommend, setRecommend] = useState<boolean>(true);
  const [photos, setPhotos] = useState<string[]>([
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80',
  ]);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

    // Mock booking to review
  const booking: Booking = {
    id: 'HC-2026-8942',
    referenceNumber: 'HC-2026-8942',
    status: 'completed',
    serviceCategory: 'Plomberie',
    description: 'Reparation fuite eau',
    urgency: 'normal',
    client: { id: 'client-101', name: 'Thomas Martin', phone: '+33 6 12 34 56 78', address: '142 Av. Champs-Elysees, 75008 Paris' },
    provider: { id: 'prov-202', name: 'Marc Dupont', title: 'Plombier', phone: '+33 6 98 76 54 32', avatarUrl: '', rating: 4.9, hourlyRate: 55 },
    scheduledDate: '14 Octobre 2026',
    scheduledTime: '10:00',
    createdAt: '13 Octobre 2026',
    pricing: { basePrice: 60, urgencyFee: 0, platformFee: 6, total: 66 },
    timeline: [],
    address: '142 Av. Champs-Elysees, 75008 Paris',
    clientId: 'client-101',
    clientName: 'Thomas Martin',
    clientAvatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
    clientPhone: '+33 6 12 34 56 78',
    providerId: 'prov-202',
    providerName: 'Marc Dupont',
    providerAvatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80',
    providerPhone: '+33 6 98 76 54 32',
    providerSpecialty: 'Plombier Chauffagiste',
    date: '14 Octobre 2026',
    time: '10:00',
    amount: 60.0,
    commission: 6.0,
    total: 66.0,
    durationHours: 2,
  };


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

  const handleAddPhotoMock = () => {
    const newPhotos = [
      'https://images.unsplash.com/photo-1585704032915-c3400ca199e7?auto=format&fit=crop&w=400&q=80',
      'https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=400&q=80',
    ];
    if (photos.length < 3) {
      setPhotos([...photos, newPhotos[photos.length % 2]]);
    } else {
      alert('Maximum de 3 photos atteint.');
    }
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  if (isSubmitted) {
    return (
      <div className="review-form-container">
        <div className="review-card review-submitted-success">
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🎉</div>
          <h2>Merci pour votre évaluation !</h2>
          <p style={{ color: '#4B5563', maxWidth: '480px', margin: '0 auto 24px auto' }}>
            Votre avis a bien été publié sur le profil de <strong>{booking.providerName}</strong>. Vos
            retours aident la communauté HomeCare à faire le meilleur choix en toute confiance.
          </p>
          <button
            className="submit-review-btn"
            style={{ maxWidth: '280px', margin: '0 auto' }}
            onClick={() => setIsSubmitted(false)}
          >
            Modifier mon avis
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="review-form-container">
      <div className="review-card">
        {/* Booking Summary */}
        <div className="review-booking-summary">
          <div className="review-summary-left">
            <img
              src={booking.providerAvatar}
              alt={booking.providerName}
              className="review-prov-avatar"
            />
            <div>
              <div className="review-summary-service">{booking.serviceTitle}</div>
              <div className="review-summary-provider">
                Prestation réalisée par {booking.providerName} ({booking.providerSpecialty})
              </div>
            </div>
          </div>
          <div className="review-summary-meta">
            <div>{booking.date}</div>
            <div style={{ fontWeight: 700, color: '#2563EB' }}>{(booking.total ?? 0).toFixed(2)} € réglés</div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          {/* Main Rating */}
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

          {/* Sub-criteria Ratings */}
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

          {/* Detailed Comment Area */}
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

          {/* Photos Upload */}
          <div className="review-photo-section">
            <div className="photo-section-title">Ajouter des photos du travail réalisé</div>
            <div className="photo-section-desc">
              Montrez le résultat final pour valoriser le travail du prestataire.
            </div>

            <div className="photo-preview-grid">
              {photos.map((src, i) => (
                <div key={i} className="photo-thumb-wrap">
                  <img src={src} alt={`Preuve ${i + 1}`} />
                  <button
                    type="button"
                    className="remove-thumb-btn"
                    onClick={() => handleRemovePhoto(i)}
                  >
                    ✕
                  </button>
                </div>
              ))}

              {photos.length < 3 && (
                <button
                  type="button"
                  className="add-photo-btn"
                  onClick={handleAddPhotoMock}
                >
                  <span style={{ fontSize: '1.4rem' }}>📷</span>
                  <span>+ Ajouter</span>
                </button>
              )}
            </div>
          </div>

          {/* Recommendation Switch */}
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

          {/* Submit */}
          <button type="submit" className="submit-review-btn">
            Publier mon évaluation
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReviewForm;
