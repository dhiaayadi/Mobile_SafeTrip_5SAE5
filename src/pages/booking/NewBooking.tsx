import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './NewBooking.css';
import type { Provider, ServiceCategory, UrgencyLevel, TimeSlot } from '../../types';

export const NewBooking: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<string>('plomberie');
  const [description, setDescription] = useState<string>('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
  const [address, setAddress] = useState<string>('15 Rue de Rivoli, 75001 Paris');
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('p1');
  const [selectedDate, setSelectedDate] = useState<string>('2024-10-18');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('slot-2');
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);

  const categories: ServiceCategory[] = [
    { id: 'plomberie', name: 'Plomberie', icon: '🔧', description: 'Fuite d’eau, tuyauterie, robinetterie, chauffe-eau', priceStart: '45€' },
    { id: 'electricite', name: 'Électricité', icon: '⚡', description: 'Tableau électrique, panne de courant, prises', priceStart: '50€' },
    { id: 'climatisation', name: 'Climatisation', icon: '❄️', description: 'Entretien PAC, recharge fluide, dépannage', priceStart: '65€' },
    { id: 'nettoyage', name: 'Nettoyage', icon: '🧹', description: 'Ménage régulier, vitrerie, fin de chantier', priceStart: '25€/h' },
    { id: 'peinture', name: 'Peinture', icon: '🎨', description: 'Murs, plafonds, boiseries, rénovation', priceStart: '30€/m²' },
    { id: 'menuiserie', name: 'Menuiserie', icon: '🪚', description: 'Parquet, meubles, portes et fenêtres', priceStart: '55€' },
    { id: 'serrurerie', name: 'Serrurerie', icon: '🔑', description: 'Ouverture de porte 24/7, blindage, serrure', priceStart: '60€' },
    { id: 'electromenager', name: 'Électroménager', icon: '🔌', description: 'Lave-linge, four, lave-vaisselle, frigo', priceStart: '40€' }
  ];

  const urgencyOptions: { level: UrgencyLevel; label: string; desc: string; surcharge: number; badgeColor: string }[] = [
    { level: 'low', label: 'Flexible', desc: 'Intervention d’ici 5 à 7 jours', surcharge: 0, badgeColor: '#10B981' },
    { level: 'normal', label: 'Standard', desc: 'Intervention d’ici 48h à 72h', surcharge: 0, badgeColor: '#2563EB' },
    { level: 'urgent', label: 'Prioritaire (24h)', desc: 'Intervention dans la journée ou demain matin', surcharge: 25, badgeColor: '#F59E0B' },
    { level: 'emergency', label: 'Urgence Immédiate (2h)', desc: 'Artisan dépêché en moins de 120 minutes', surcharge: 50, badgeColor: '#EF4444' }
  ];

  const recommendedProviders: Provider[] = [
    {
      id: 'p1',
      name: 'Laurent Moreau',
      email: 'l.moreau@artisan.fr',
      phone: '06 78 90 12 34',
      role: 'provider',
      avatarUrl: '👨‍🔧',
      title: 'Plombier Chauffagiste Certifié',
      rating: 4.9,
      reviewsCount: 148,
      hourlyRate: 55,
      trustScore: 98,
      responseTime: '15 min',
      completedJobs: 412,
      verified: true,
      badges: ['Vérifié', 'Top Prestataire', 'Assurance Décennale'],
      specialties: ['Plomberie', 'Chauffe-eau'],
      distance: '1.8 km de votre adresse'
    },
    {
      id: 'p2',
      name: 'Élodie Bernard',
      email: 'elodie.b@depannage.fr',
      phone: '06 11 22 33 44',
      role: 'provider',
      avatarUrl: '👩‍🔧',
      title: 'Artisane Plombière Dépanneuse',
      rating: 4.8,
      reviewsCount: 96,
      hourlyRate: 50,
      trustScore: 95,
      responseTime: '20 min',
      completedJobs: 230,
      verified: true,
      badges: ['Vérifié', 'Super Réactif'],
      specialties: ['Plomberie', 'Sanitaire'],
      distance: '2.5 km de votre adresse'
    },
    {
      id: 'p3',
      name: 'Sébastien Klein',
      email: 's.klein@services.fr',
      phone: '06 55 44 33 22',
      role: 'provider',
      avatarUrl: '🧑‍🔧',
      title: 'Expert Rénovation & Urgence',
      rating: 4.95,
      reviewsCount: 210,
      hourlyRate: 60,
      trustScore: 99,
      responseTime: '10 min',
      completedJobs: 580,
      verified: true,
      badges: ['Vérifié', 'Artisan d’Or', 'Garantie Totale'],
      specialties: ['Plomberie', 'Canalisations'],
      distance: '3.1 km de votre adresse'
    }
  ];

  const calendarDays = [
    { date: '2024-10-17', dayName: 'Jeu', dayNum: '17' },
    { date: '2024-10-18', dayName: 'Ven', dayNum: '18' },
    { date: '2024-10-19', dayName: 'Sam', dayNum: '19' },
    { date: '2024-10-21', dayName: 'Lun', dayNum: '21' },
    { date: '2024-10-22', dayName: 'Mar', dayNum: '22' }
  ];

  const timeSlots: TimeSlot[] = [
    { id: 'slot-1', date: selectedDate, startTime: '08:30', endTime: '10:30', available: true },
    { id: 'slot-2', date: selectedDate, startTime: '11:00', endTime: '13:00', available: true },
    { id: 'slot-3', date: selectedDate, startTime: '14:00', endTime: '16:00', available: false },
    { id: 'slot-4', date: selectedDate, startTime: '16:30', endTime: '18:30', available: true },
    { id: 'slot-5', date: selectedDate, startTime: '19:00', endTime: '21:00', available: true }
  ];

  // Price calculations
  const chosenProvider = recommendedProviders.find((p) => p.id === selectedProviderId) || recommendedProviders[0];
  const chosenUrgencyObj = urgencyOptions.find((u) => u.level === urgency) || urgencyOptions[1];
  const chosenCategoryObj = categories.find((c) => c.id === selectedCategory) || categories[0];
  const chosenTimeSlotObj = timeSlots.find((s) => s.id === selectedTimeSlot) || timeSlots[0];

  const basePrice = chosenProvider.hourlyRate;
  const urgencyFee = chosenUrgencyObj.surcharge;
  const platformFee = 4.90;
  const totalPrice = basePrice + urgencyFee + platformFee;

  const handleAddDemoPhoto = () => {
    if (uploadedPhotos.length < 3) {
      setUploadedPhotos([...uploadedPhotos, `photo_${uploadedPhotos.length + 1}.jpg`]);
    }
  };

  const handleRemovePhoto = (idx: number) => {
    setUploadedPhotos(uploadedPhotos.filter((_, i) => i !== idx));
  };

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsConfirmed(true);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="hc-booking-page">
      <div className="hc-booking-container">
        {/* Progress Bar Top */}
        <div className="hc-booking-header">
          <div className="hc-booking-title-row">
            <div>
              <span className="hc-booking-badge">Module Réservation</span>
              <h1 className="hc-booking-title">Nouvelle Demande d'Intervention</h1>
            </div>
            <span className="hc-step-counter">Étape {currentStep} sur 5</span>
          </div>

          <div className="hc-progress-track">
            <div
              className="hc-progress-fill"
              style={{ width: `${(currentStep / 5) * 100}%` }}
            ></div>
          </div>

          <div className="hc-steps-horizontal">
            <div className={`hc-step-dot-label ${currentStep >= 1 ? 'active' : ''}`}>1. Catégorie</div>
            <div className={`hc-step-dot-label ${currentStep >= 2 ? 'active' : ''}`}>2. Description</div>
            <div className={`hc-step-dot-label ${currentStep >= 3 ? 'active' : ''}`}>3. Prestataire</div>
            <div className={`hc-step-dot-label ${currentStep >= 4 ? 'active' : ''}`}>4. Créneau</div>
            <div className={`hc-step-dot-label ${currentStep >= 5 ? 'active' : ''}`}>5. Confirmation</div>
          </div>
        </div>

        {/* Success Confirmation View */}
        {isConfirmed ? (
          <div className="hc-booking-success-view">
            <div className="hc-success-symbol">🎉</div>
            <h2 className="hc-success-headline">Votre demande a été envoyée avec succès !</h2>
            <p className="hc-success-subtext">
              L'artisan <strong>{chosenProvider.name}</strong> a reçu votre notification immédiate. Vous recevrez une confirmation sous quelques minutes.
            </p>

            <div className="hc-success-summary-card">
              <div className="hc-summary-row">
                <span>Numéro de dossier :</span>
                <strong>HC-2024-9182</strong>
              </div>
              <div className="hc-summary-row">
                <span>Prestation :</span>
                <strong>{chosenCategoryObj.icon} {chosenCategoryObj.name}</strong>
              </div>
              <div className="hc-summary-row">
                <span>Date & Heure :</span>
                <strong>{selectedDate} à {chosenTimeSlotObj.startTime}</strong>
              </div>
              <div className="hc-summary-row">
                <span>Prestataire assigné :</span>
                <strong>{chosenProvider.name}</strong>
              </div>
              <div className="hc-summary-row">
                <span>Adresse :</span>
                <strong>{address}</strong>
              </div>
              <div className="hc-summary-row total">
                <span>Total estimé :</span>
                <strong className="text-primary">{totalPrice.toFixed(2)} €</strong>
              </div>
            </div>

            <div className="hc-success-actions-row">
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={() => navigate('/tracking/HC-2026-8942')}
              >
                Suivre l'intervention en direct (GPS)
              </button>
              <button
                type="button"
                className="hc-btn hc-btn-secondary"
                onClick={() => navigate('/bookings')}
              >
                Retour à mes réservations
              </button>
            </div>
          </div>
        ) : (
          <div className="hc-booking-body-card">
            {/* STEP 1: SERVICE CATEGORY */}
            {currentStep === 1 && (
              <div className="hc-step-section animated">
                <h2 className="hc-step-title">Sélectionnez la catégorie de service</h2>
                <p className="hc-step-desc">
                  Choisissez le domaine d'expertise correspondant le mieux à vos travaux ou dépannage.
                </p>

                <div className="hc-cat-cards-grid">
                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <div
                        key={cat.id}
                        className={`hc-cat-select-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedCategory(cat.id)}
                      >
                        <div className="hc-cat-icon-frame">{cat.icon}</div>
                        <div className="hc-cat-info">
                          <h3 className="hc-cat-name">{cat.name}</h3>
                          <p className="hc-cat-details">{cat.description}</p>
                          <span className="hc-cat-pricing">Dès {cat.priceStart}</span>
                        </div>
                        <div className="hc-cat-check-circle">
                          {isSelected && <span>✓</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: DETAILS, URGENCY, ADDRESS & PHOTOS */}
            {currentStep === 2 && (
              <div className="hc-step-section animated">
                <h2 className="hc-step-title">Détails de votre besoin</h2>
                <p className="hc-step-desc">
                  Plus votre description est précise, plus l'artisan pourra se préparer avec les outils appropriés.
                </p>

                {/* Description */}
                <div className="hc-form-box">
                  <label className="hc-field-label">Description du problème *</label>
                  <textarea
                    className="hc-textarea"
                    rows={4}
                    placeholder="Expliquez en détail ce qui ne fonctionne pas, la marque de l'appareil ou l'ampleur des travaux..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  ></textarea>
                </div>

                {/* Photos Upload Area */}
                <div className="hc-form-box">
                  <label className="hc-field-label">Photos du problème (optionnel mais conseillé)</label>
                  <div className="hc-upload-dropzone" onClick={handleAddDemoPhoto}>
                    <span className="hc-dropzone-icon">📷</span>
                    <span className="hc-dropzone-main">Cliquez pour ajouter une photo</span>
                    <span className="hc-dropzone-sub">Formats acceptés : JPG, PNG (Max 5 Mo)</span>
                  </div>

                  {uploadedPhotos.length > 0 && (
                    <div className="hc-uploaded-chips">
                      {uploadedPhotos.map((photo, i) => (
                        <div key={i} className="hc-photo-chip">
                          <span>🖼️ {photo}</span>
                          <button
                            type="button"
                            className="hc-photo-remove-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemovePhoto(i);
                            }}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Urgency selector */}
                <div className="hc-form-box">
                  <label className="hc-field-label">Niveau d'urgence</label>
                  <div className="hc-urgency-grid">
                    {urgencyOptions.map((opt) => (
                      <div
                        key={opt.level}
                        className={`hc-urgency-card ${urgency === opt.level ? 'selected' : ''}`}
                        onClick={() => setUrgency(opt.level)}
                      >
                        <div className="hc-urgency-top">
                          <span
                            className="hc-urgency-badge"
                            style={{ backgroundColor: `${opt.badgeColor}20`, color: opt.badgeColor }}
                          >
                            {opt.label}
                          </span>
                          {opt.surcharge > 0 && (
                            <span className="hc-urgency-fee">+{opt.surcharge}€</span>
                          )}
                        </div>
                        <p className="hc-urgency-text">{opt.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Address */}
                <div className="hc-form-box">
                  <label className="hc-field-label">Lieu de l'intervention *</label>
                  <div className="hc-input-with-icon">
                    <span className="hc-field-icon">📍</span>
                    <input
                      type="text"
                      className="hc-field-input"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="123 Rue Exemple, Ville"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: PROVIDER SELECTION */}
            {currentStep === 3 && (
              <div className="hc-step-section animated">
                <h2 className="hc-step-title">Choisissez votre professionnel</h2>
                <p className="hc-step-desc">
                  Voici nos artisans certifiés recommandés disponibles dans votre secteur géographique.
                </p>

                <div className="hc-providers-cards-list">
                  {recommendedProviders.map((prov) => {
                    const isSelected = selectedProviderId === prov.id;
                    return (
                      <div
                        key={prov.id}
                        className={`hc-prov-choice-card ${isSelected ? 'selected' : ''}`}
                        onClick={() => setSelectedProviderId(prov.id)}
                      >
                        <div className="hc-choice-avatar">
                          <span>{prov.avatarUrl}</span>
                        </div>

                        <div className="hc-choice-details">
                          <div className="hc-choice-name-row">
                            <h3 className="hc-choice-name">{prov.name}</h3>
                            <span className="hc-choice-rating">★ {prov.rating} ({prov.reviewsCount})</span>
                          </div>
                          <div className="hc-choice-title">{prov.title}</div>
                          <div className="hc-choice-meta">
                            <span>📍 {prov.distance}</span>
                            <span>•</span>
                            <span>⏱️ Réponse {prov.responseTime}</span>
                            <span>•</span>
                            <span>🔧 {prov.completedJobs} interventions</span>
                          </div>
                        </div>

                        <div className="hc-choice-pricing">
                          <span className="hc-choice-rate">{prov.hourlyRate}€</span>
                          <span className="hc-choice-rate-sub">/ heure</span>
                          <button
                            type="button"
                            className={`hc-choice-btn ${isSelected ? 'active' : ''}`}
                          >
                            {isSelected ? 'Sélectionné ✓' : 'Choisir'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: TIME SLOT SELECTION */}
            {currentStep === 4 && (
              <div className="hc-step-section animated">
                <h2 className="hc-step-title">Choisissez le jour et l'horaire</h2>
                <p className="hc-step-desc">
                  Sélectionnez un créneau de passage pour l'artisan <strong>{chosenProvider.name}</strong>.
                </p>

                {/* Day selector */}
                <div className="hc-calendar-strip">
                  {calendarDays.map((d) => (
                    <button
                      key={d.date}
                      type="button"
                      className={`hc-cal-day-btn ${selectedDate === d.date ? 'selected' : ''}`}
                      onClick={() => setSelectedDate(d.date)}
                    >
                      <span className="hc-cal-day-name">{d.dayName}</span>
                      <span className="hc-cal-day-num">{d.dayNum}</span>
                    </button>
                  ))}
                </div>

                {/* Time slots */}
                <div className="hc-slots-container">
                  <h3 className="hc-slots-heading">Créneaux horaires disponibles</h3>
                  <div className="hc-slots-grid">
                    {timeSlots.map((slot) => {
                      const isSelected = selectedTimeSlot === slot.id;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={!slot.available}
                          className={`hc-slot-btn ${isSelected ? 'selected' : ''} ${!slot.available ? 'disabled' : ''}`}
                          onClick={() => setSelectedTimeSlot(slot.id)}
                        >
                          <span className="hc-slot-clock">🕒</span>
                          <span className="hc-slot-time">{slot.startTime} - {slot.endTime}</span>
                          {!slot.available && <span className="hc-slot-booked-tag">Complet</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5: SUMMARY & CONFIRMATION */}
            {currentStep === 5 && (
              <div className="hc-step-section animated">
                <h2 className="hc-step-title">Récapitulatif & Confirmation</h2>
                <p className="hc-step-desc">
                  Vérifiez toutes les informations avant de transmettre votre demande au prestataire.
                </p>

                <div className="hc-summary-grid">
                  <div className="hc-summary-card-left">
                    <div className="hc-summary-block">
                      <h4 className="hc-block-heading">Prestation demandée</h4>
                      <div className="hc-summary-item-line">
                        <span className="hc-item-icon">{chosenCategoryObj.icon}</span>
                        <div>
                          <strong>{chosenCategoryObj.name}</strong>
                          <p className="hc-item-desc">{description || 'Aucune description saisie'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="hc-summary-block">
                      <h4 className="hc-block-heading">Professionnel sélectionné</h4>
                      <div className="hc-summary-item-line">
                        <span className="hc-item-icon">{chosenProvider.avatarUrl}</span>
                        <div>
                          <strong>{chosenProvider.name}</strong>
                          <p className="hc-item-desc">{chosenProvider.title} • {chosenProvider.rating} ★</p>
                        </div>
                      </div>
                    </div>

                    <div className="hc-summary-block">
                      <h4 className="hc-block-heading">Date & Lieu de passage</h4>
                      <p className="hc-item-desc">📅 Le {selectedDate} ({chosenTimeSlotObj.startTime} - {chosenTimeSlotObj.endTime})</p>
                      <p className="hc-item-desc">📍 {address}</p>
                      <p className="hc-item-desc">⚡ Niveau d'urgence : <strong>{chosenUrgencyObj.label}</strong></p>
                    </div>
                  </div>

                  <div className="hc-summary-card-right">
                    <h4 className="hc-block-heading">Détail du Tarif</h4>

                    <div className="hc-price-lines">
                      <div className="hc-price-line">
                        <span>Main d'œuvre estimée (1h)</span>
                        <span>{basePrice.toFixed(2)} €</span>
                      </div>

                      {urgencyFee > 0 && (
                        <div className="hc-price-line">
                          <span>Majoration urgence ({chosenUrgencyObj.label})</span>
                          <span>+{urgencyFee.toFixed(2)} €</span>
                        </div>
                      )}

                      <div className="hc-price-line">
                        <span>Frais de protection & garantie</span>
                        <span>{platformFee.toFixed(2)} €</span>
                      </div>

                      <div className="hc-price-divider"></div>

                      <div className="hc-price-line total-highlight">
                        <span>Total estimé TTC</span>
                        <span className="hc-total-amount">{totalPrice.toFixed(2)} €</span>
                      </div>
                    </div>

                    <div className="hc-security-guarantee-note">
                      <span>🛡️</span>
                      <p>
                        <strong>Paiement sécurisé avec séquestre :</strong> Vous ne serez débité qu'une fois l'intervention terminée et validée par vos soins.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="hc-booking-nav-footer">
              {currentStep > 1 ? (
                <button
                  type="button"
                  className="hc-btn hc-btn-secondary"
                  onClick={handlePrev}
                >
                  ← Étape précédente
                </button>
              ) : (
                <div></div>
              )}

              <button
                type="button"
                className="hc-btn hc-btn-primary hc-btn-next-step"
                onClick={handleNext}
              >
                {currentStep === 5 ? 'Confirmer la réservation ✓' : 'Étape suivante →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewBooking;
