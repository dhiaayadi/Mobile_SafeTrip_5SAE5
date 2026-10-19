import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './NewBooking.css';
import type { Provider, ServiceCategory, UrgencyLevel, TimeSlot } from '../../types';
import { AcceptanceBar } from '../../components/ai/AcceptanceBar';
import { GeminiSmartSearch } from '../../components/ai/GeminiSmartSearch';
import type { GeminiIntent } from '../../services/aiService';

export const NewBooking: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Dynamic today ISO date
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<string>('plomberie');
  const [description, setDescription] = useState<string>('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('normal');
  const [address, setAddress] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('homecare_active_user');
      const u = saved ? JSON.parse(saved) : null;
      if (u?.address_street || u?.address_city) {
        return `${u.address_street || ''}, ${u.address_city || ''}`.trim().replace(/^,|,$/g, '');
      }
    } catch {}
    return '15 Rue de la Liberté, Tunis';
  });
  const [uploadedPhotos, setUploadedPhotos] = useState<string[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('slot-2');
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [createdBooking, setCreatedBooking] = useState<any>(null);

  // Providers from real database
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState<boolean>(true);
  const [showAllProviders, setShowAllProviders] = useState<boolean>(false);
  const [providerSortBy, setProviderSortBy] = useState<'ai' | 'rating' | 'price'>('ai');

  useEffect(() => {
    const fetchProviders = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/providers');
        if (res.ok) {
          const data = await res.json();
          if (data.providers && data.providers.length > 0) {
            setProviders(data.providers);
          }
        }
      } catch (err) {
        console.error('Erreur chargement prestataires:', err);
      } finally {
        setLoadingProviders(false);
      }
    };
    fetchProviders();
  }, []);

  // Normaliser pour un filtrage tolérant (sans accents, minuscules)
  const normalizeText = (s?: string) =>
    (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  // Filtrer les prestataires selon la catégorie sélectionnée
  const filteredProviders = useMemo(() => {
    if (showAllProviders) return providers;
    if (!selectedCategory) return providers;

    const target = normalizeText(selectedCategory);
    // Racine du mot clé : "plomb", "elec", "clim", "pein", "menu", "serr", "nett"
    const prefix = target.slice(0, 4);

    const matches = providers.filter((p) => {
      const spec = normalizeText(p.specialty);
      const title = normalizeText(p.title);
      const name = normalizeText(p.name);
      const specs = (p.specialties || []).map(normalizeText);

      return (
        spec.includes(target) ||
        spec.includes(prefix) ||
        title.includes(target) ||
        title.includes(prefix) ||
        name.includes(target) ||
        name.includes(prefix) ||
        specs.some((s) => s.includes(target) || s.includes(prefix))
      );
    });

    return matches;
  }, [providers, selectedCategory, showAllProviders]);

  // Tri dynamique (IA, Note, Prix)
  const sortedFilteredProviders = useMemo(() => {
    const list = [...filteredProviders];
    if (providerSortBy === 'rating') {
      return list.sort((a, b) => (b.rating || 5) - (a.rating || 5));
    }
    if (providerSortBy === 'price') {
      return list.sort((a, b) => (a.hourlyRate || 50) - (b.hourlyRate || 50));
    }
    // 'ai' -> Score composite basé sur la note et le volume de missions
    return list.sort((a, b) => {
      const scoreA = (a.rating || 4.5) * 10 + (a.completedJobs || 20) * 0.05 - (a.hourlyRate || 50) * 0.05;
      const scoreB = (b.rating || 4.5) * 10 + (b.completedJobs || 20) * 0.05 - (b.hourlyRate || 50) * 0.05;
      return scoreB - scoreA;
    });
  }, [filteredProviders, providerSortBy]);

  // Synchroniser la sélection du prestataire dès que la liste filtrée change
  useEffect(() => {
    if (sortedFilteredProviders.length > 0) {
      if (!sortedFilteredProviders.some((p) => p.id === selectedProviderId)) {
        setSelectedProviderId(sortedFilteredProviders[0].id);
      }
    } else {
      setSelectedProviderId('');
    }
  }, [sortedFilteredProviders, selectedProviderId]);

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

  // Dynamic calendar dates starting today
  const calendarDays = useMemo(() => {
    const days = [];
    const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      days.push({
        date: iso,
        dayName: dayNames[d.getDay()],
        dayNum: String(d.getDate()).padStart(2, '0'),
      });
    }
    return days;
  }, []);

  const timeSlots: TimeSlot[] = [
    { id: 'slot-1', date: selectedDate, startTime: '08:30', endTime: '10:30', available: true },
    { id: 'slot-2', date: selectedDate, startTime: '11:00', endTime: '13:00', available: true },
    { id: 'slot-3', date: selectedDate, startTime: '14:00', endTime: '16:00', available: true },
    { id: 'slot-4', date: selectedDate, startTime: '16:30', endTime: '18:30', available: true },
    { id: 'slot-5', date: selectedDate, startTime: '19:00', endTime: '21:00', available: true }
  ];

  // Fallback default provider if db empty
  const defaultProvider: Provider = {
    id: 'default',
    name: 'Artisan Partenaire HomeCare',
    email: 'contact@homecare.com',
    phone: '+216 70 000 000',
    role: 'provider',
    avatarUrl: '👨‍🔧',
    title: 'Professionnel Agréé',
    rating: 4.9,
    reviewsCount: 120,
    hourlyRate: 50,
    trustScore: 98,
    responseTime: '~30 min',
    completedJobs: 210,
    verified: true,
    badges: ['Vérifié', 'Garantie Décennale'],
    specialties: ['Général'],
    distance: 'Proche de vous'
  };

  const chosenProvider =
    sortedFilteredProviders.find((p) => p.id === selectedProviderId) ||
    sortedFilteredProviders[0] ||
    providers.find((p) => p.id === selectedProviderId) ||
    providers[0] ||
    defaultProvider;
  const chosenUrgencyObj = urgencyOptions.find((u) => u.level === urgency) || urgencyOptions[1];
  const chosenCategoryObj = categories.find((c) => c.id === selectedCategory) || categories[0];
  const chosenTimeSlotObj = timeSlots.find((s) => s.id === selectedTimeSlot) || timeSlots[0];

  const basePrice = chosenProvider.hourlyRate || 50;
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

  const handleNext = async () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      // Step 5: Save directly into PostgreSQL database!
      setIsSubmitting(true);
      setSubmitError('');
      try {
        const token = localStorage.getItem('homecare_token');
        const activeUserStr = localStorage.getItem('homecare_active_user');
        let activeUserId: string | null = null;
        try {
          if (activeUserStr) {
            const u = JSON.parse(activeUserStr);
            activeUserId = u.id;
          }
        } catch {}

        const isUUID = (str: string | null): boolean =>
          !!str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);

        const bookingPayload = {
          serviceCategory: chosenCategoryObj.name,
          serviceIcon: chosenCategoryObj.icon,
          description: description.trim() || `Intervention ${chosenCategoryObj.name}`,
          urgency: urgency,
          scheduledDate: selectedDate,
          scheduledTime: chosenTimeSlotObj.startTime,
          address: address.trim() || 'Adresse par défaut',
          providerId: chosenProvider?.id && chosenProvider.id !== 'default' && isUUID(chosenProvider.id) ? chosenProvider.id : null,
          clientId: isUUID(activeUserId) ? activeUserId : null,
          basePrice: basePrice,
          urgencyFee: urgencyFee,
          platformFee: platformFee,
          total: totalPrice,
        };

        const reqHeaders: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (token) {
          reqHeaders['Authorization'] = `Bearer ${token}`;
        }

        let res: Response;
        try {
          res = await fetch('/api/bookings', {
            method: 'POST',
            headers: reqHeaders,
            body: JSON.stringify(bookingPayload),
          });
          if (!res.ok && res.status !== 404 && res.status !== 502) {
            // response received
          }
        } catch {
          res = await fetch('http://localhost:5000/api/bookings', {
            method: 'POST',
            headers: reqHeaders,
            body: JSON.stringify(bookingPayload),
          });
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Erreur lors de l\'enregistrement dans la base de données');
        }

        const bRef = data.booking?.referenceNumber || data.booking?.reference_number || data.booking?.id;
        if (bRef) {
          localStorage.setItem('homecare_last_booking_ref', String(bRef));
        }

        setCreatedBooking(data.booking);
        setIsConfirmed(true);
      } catch (err: any) {
        console.error('Erreur réservation:', err);
        setSubmitError(err.message || 'Impossible de contacter le serveur');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleApplyGeminiIntent = (intent: GeminiIntent) => {
    // 1. Catégorie
    if (intent.category && categories.some((c) => c.id === intent.category)) {
      setSelectedCategory(intent.category);
    }
    // 2. Niveau d'urgence
    if (intent.urgency) {
      setUrgency(intent.urgency as UrgencyLevel);
    }
    // 3. Date & Créneau horaire
    if (typeof intent.day_offset === 'number') {
      const d = new Date();
      d.setDate(d.getDate() + intent.day_offset);
      setSelectedDate(d.toISOString().split('T')[0]);
    }
    if (intent.time_slot) {
      setSelectedTimeSlot(intent.time_slot);
    }
    // 4. Description du problème
    if (intent.summary) {
      setDescription(intent.summary);
    }
    // 5. Redirection automatique vers le choix du prestataire (Étape 3 classée par XGBoost)
    setTimeout(() => {
      setCurrentStep(3);
    }, 700);
  };

  return (
    <div className="hc-booking-page">
      <div className="hc-booking-container">
        {/* Progress Bar Top - Only show when NOT confirmed */}
        {!isConfirmed && (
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
        )}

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
                <strong style={{ color: '#2563EB', fontSize: '1.05rem' }}>
                  #{createdBooking?.referenceNumber || createdBooking?.reference_number || 'HC-2026-ENR'}
                </strong>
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
                <strong className="text-primary">
                  {(createdBooking?.pricing?.total || totalPrice).toFixed(2)} €
                </strong>
              </div>
            </div>

            <div className="hc-success-actions-row">
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={() => {
                  const targetRef = createdBooking?.referenceNumber || createdBooking?.reference_number || createdBooking?.id || localStorage.getItem('homecare_last_booking_ref') || '';
                  navigate(`/tracking/${targetRef}`);
                }}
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
                {/* Assistant IA — Google Gemini (Google AI Studio) */}
                <GeminiSmartSearch onApplyIntent={handleApplyGeminiIntent} />

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '24px 0 16px' }}>
                  <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
                  <span style={{ fontSize: '0.78rem', color: '#94A3B8', fontWeight: 700, letterSpacing: '0.05em' }}>
                    OU SÉLECTIONNEZ MANUELLEMENT
                  </span>
                  <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
                </div>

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
                  {chosenCategoryObj
                    ? <>Artisans spécialisés en <strong>{chosenCategoryObj.name}</strong> disponibles dans votre secteur.</>
                    : 'Voici nos artisans certifiés recommandés disponibles dans votre secteur géographique.'
                  }
                </p>

                {/* Barre de tri & filtre */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.82rem', color: '#64748B', fontWeight: 600 }}>Trier par :</span>
                    <button
                      type="button"
                      onClick={() => setProviderSortBy('ai')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '20px',
                        border: '1px solid',
                        borderColor: providerSortBy === 'ai' ? '#3B82F6' : '#E2E8F0',
                        background: providerSortBy === 'ai' ? '#EFF6FF' : '#FFFFFF',
                        color: providerSortBy === 'ai' ? '#2563EB' : '#475569',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      ✨ Recommandation IA (XGBoost)
                    </button>
                    <button
                      type="button"
                      onClick={() => setProviderSortBy('rating')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '20px',
                        border: '1px solid',
                        borderColor: providerSortBy === 'rating' ? '#3B82F6' : '#E2E8F0',
                        background: providerSortBy === 'rating' ? '#EFF6FF' : '#FFFFFF',
                        color: providerSortBy === 'rating' ? '#2563EB' : '#475569',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      ★ Meilleure note
                    </button>
                    <button
                      type="button"
                      onClick={() => setProviderSortBy('price')}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '20px',
                        border: '1px solid',
                        borderColor: providerSortBy === 'price' ? '#3B82F6' : '#E2E8F0',
                        background: providerSortBy === 'price' ? '#EFF6FF' : '#FFFFFF',
                        color: providerSortBy === 'price' ? '#2563EB' : '#475569',
                        fontWeight: 600,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      💶 Tarif
                    </button>
                  </div>

                  {/* Toggle "voir tous" si on filtre */}
                  <div>
                    {!showAllProviders && filteredProviders.length < providers.length && (
                      <button
                        type="button"
                        onClick={() => setShowAllProviders(true)}
                        style={{ background: 'none', border: 'none', color: '#3B82F6', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                      >
                        Voir tous les prestataires ({providers.length})
                      </button>
                    )}
                    {showAllProviders && (
                      <button
                        type="button"
                        onClick={() => setShowAllProviders(false)}
                        style={{ background: 'none', border: 'none', color: '#3B82F6', cursor: 'pointer', fontSize: '0.85rem', textDecoration: 'underline' }}
                      >
                        ← Filtrer par {chosenCategoryObj?.name || 'catégorie'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="hc-providers-cards-list">
                  {loadingProviders ? (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                      Chargement des artisans depuis la base de données...
                    </div>
                  ) : sortedFilteredProviders.length === 0 ? (
                    <div style={{ padding: '24px', textAlign: 'center', color: '#64748B' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🔍</div>
                      <p>Aucun artisan disponible pour la catégorie <strong>"{chosenCategoryObj?.name}"</strong>.</p>
                      <button
                        type="button"
                        onClick={() => setShowAllProviders(true)}
                        style={{ marginTop: '8px', padding: '8px 16px', background: '#3B82F6', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                      >
                        Voir tous les artisans
                      </button>
                    </div>
                  ) : (
                    sortedFilteredProviders.map((prov, idx) => {
                      const isSelected = selectedProviderId === prov.id;
                      const isTopAi = idx === 0 && providerSortBy === 'ai';
                      const avatarContent = prov.avatarUrl ? (
                        prov.avatarUrl.startsWith('http') ? (
                          <img src={prov.avatarUrl} alt={prov.name} style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }} />
                        ) : (
                          prov.avatarUrl
                        )
                      ) : (
                        '👨‍🔧'
                      );

                      return (
                        <div
                          key={prov.id}
                          className={`hc-prov-choice-card ${isSelected ? 'selected' : ''}`}
                          onClick={() => setSelectedProviderId(prov.id)}
                          style={isTopAi ? { borderColor: '#3B82F6', boxShadow: '0 0 0 1px #3B82F630' } : undefined}
                        >
                          <div className="hc-choice-avatar">
                            <span>{avatarContent}</span>
                          </div>

                          <div className="hc-choice-details">
                            <div className="hc-choice-name-row">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <h3 className="hc-choice-name">{prov.name}</h3>
                                {isTopAi && (
                                  <span style={{ padding: '2px 8px', borderRadius: '12px', background: '#EFF6FF', color: '#2563EB', fontSize: '0.70rem', fontWeight: 700, border: '1px solid #BFDBFE' }}>
                                    ✨ Top Recommandé IA
                                  </span>
                                )}
                              </div>
                              <span className="hc-choice-rating">★ {prov.rating || 5.0} ({prov.reviewsCount || 0})</span>
                            </div>
                            <div className="hc-choice-title">{prov.title || prov.specialty || 'Artisan Qualifié'}</div>
                            <div className="hc-choice-meta">
                              <span>📍 {prov.distance || 'Tunis'}</span>
                              <span>•</span>
                              <span>⏱️ Réponse {prov.responseTime || '~30 min'}</span>
                              <span>•</span>
                              <span>🔧 {prov.completedJobs || 120} interventions</span>
                            </div>

                            {/* MODULE 3 — IA Prédiction d'acceptation (XGBoost) */}
                            <AcceptanceBar
                              category={chosenCategoryObj?.name || 'plomberie'}
                              distanceKm={parseFloat(String(prov.distance || '5').replace(/[^0-9.]/g, '')) || 5}
                              isAvailable={true}
                              acceptanceRate={0.88}
                              cancellationRate={0.03}
                            />
                          </div>

                          <div className="hc-choice-pricing">
                            <span className="hc-choice-rate">{prov.hourlyRate || 50}€</span>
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
                    })
                  )}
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

            {/* Error Message */}
            {submitError && (
              <div style={{ margin: '16px 0', padding: '12px 16px', background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#991B1B', fontSize: '0.9rem' }}>
                ⚠️ {submitError}
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="hc-booking-nav-footer">
              {currentStep > 1 ? (
                <button
                  type="button"
                  className="hc-btn hc-btn-secondary"
                  disabled={isSubmitting}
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
                disabled={isSubmitting}
                onClick={handleNext}
              >
                {isSubmitting
                  ? 'Enregistrement dans la base...'
                  : currentStep === 5
                  ? 'Confirmer la réservation ✓'
                  : 'Étape suivante →'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewBooking;
