import React, { useState, useRef } from 'react';
import './Register.css';
import type { UserRole } from '../../types';

interface RegisterFormState {
  role: UserRole;
  // Step 2: Personal info
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
  // Step 3: For Provider
  companyName: string;
  siret: string;
  hourlyRate: string;
  specialties: string[];
  idFileUploaded: boolean;
  insuranceFileUploaded: boolean;
  kbisFileUploaded: boolean;
  // For Client
  addressStreet: string;
  addressCity: string;
  addressPostalCode: string;
}

interface ValidationErrors {
  [key: string]: string;
}

export const Register: React.FC = () => {
  const [step, setStep] = useState<number>(1);
  const [formData, setFormData] = useState<RegisterFormState>({
    role: 'client',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
    companyName: '',
    siret: '',
    hourlyRate: '45',
    specialties: [],
    idFileUploaded: false,
    insuranceFileUploaded: false,
    kbisFileUploaded: false,
    addressStreet: '',
    addressCity: '',
    addressPostalCode: ''
  });

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  // Refs & noms de fichiers pour les uploads réels
  const idFileRef = useRef<HTMLInputElement>(null);
  const insuranceFileRef = useRef<HTMLInputElement>(null);
  const kbisFileRef = useRef<HTMLInputElement>(null);
  const [idFileName, setIdFileName] = useState<string>('');
  const [insuranceFileName, setInsuranceFileName] = useState<string>('');
  const [kbisFileName, setKbisFileName] = useState<string>('');

  const availableSpecialties = [
    { id: 'plomberie', name: 'Plomberie', icon: '🔧' },
    { id: 'electricite', name: 'Électricité', icon: '⚡' },
    { id: 'climatisation', name: 'Climatisation', icon: '❄️' },
    { id: 'nettoyage', name: 'Nettoyage', icon: '🧹' },
    { id: 'peinture', name: 'Peinture', icon: '🎨' },
    { id: 'menuiserie', name: 'Menuiserie', icon: '🪚' },
    { id: 'serrurerie', name: 'Serrurerie', icon: '🔑' },
    { id: 'electromenager', name: 'Électroménager', icon: '🔌' }
  ];

  const validateStep2 = (): boolean => {
    const errs: ValidationErrors = {};

    if (!formData.firstName.trim()) errs.firstName = 'Le prénom est requis.';
    if (!formData.lastName.trim()) errs.lastName = 'Le nom est requis.';
    if (!formData.email.trim()) {
      errs.email = 'L’email est requis.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errs.email = 'Format d’email invalide.';
    }
    if (!formData.phone.trim()) {
      errs.phone = 'Le numéro de téléphone est requis.';
    } else if (!/^(\+?\d[\d\s\-]{6,15})$/.test(formData.phone.replace(/\s+/g, ''))) {
      errs.phone = 'Format de téléphone invalide.';
    }
    if (!formData.password) {
      errs.password = 'Le mot de passe est obligatoire.';
    } else if (formData.password.length < 8) {
      errs.password = 'Au moins 8 caractères requis.';
    }
    if (formData.password !== formData.confirmPassword) {
      errs.confirmPassword = 'Les mots de passe ne correspondent pas.';
    }
    if (!formData.termsAccepted) {
      errs.termsAccepted = 'Vous devez accepter les conditions générales.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateStep3 = (): boolean => {
    const errs: ValidationErrors = {};

    if (formData.role === 'provider') {
      if (!formData.companyName.trim()) {
        errs.companyName = 'Le nom de votre entreprise ou raison sociale est requis.';
      }
      if (!formData.siret.trim() || formData.siret.replace(/\s/g, '').length !== 14) {
        errs.siret = 'Numéro SIRET invalide (14 chiffres requis).';
      }
      if (formData.specialties.length === 0) {
        errs.specialties = 'Sélectionnez au moins une spécialité.';
      }
      if (!formData.idFileUploaded) {
        errs.idFileUploaded = 'Veuillez téléverser une pièce d’identité.';
      }
      if (!formData.insuranceFileUploaded) {
        errs.insuranceFileUploaded = 'L’attestation d’assurance décennale ou RCP est requise.';
      }
    } else {
      if (!formData.addressStreet.trim()) errs.addressStreet = 'L’adresse est requise.';
      if (!formData.addressCity.trim()) errs.addressCity = 'La ville est requise.';
      if (!formData.addressPostalCode.trim()) errs.addressPostalCode = 'Le code postal est requis.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNext = async () => {
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      if (validateStep2()) {
        setStep(3);
      }
    } else if (step === 3) {
      if (validateStep3()) {
        setIsSubmitting(true);
        setErrors({});

        try {
          const role = formData.role === 'provider' ? 'prestataire' : 'client';

          const response = await fetch('http://localhost:5000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              firstName: formData.firstName.trim(),
              lastName: formData.lastName.trim(),
              email: formData.email.trim().toLowerCase(),
              phone: formData.phone.trim(),
              password: formData.password,
              role,
              // Provider fields
              companyName: formData.companyName || undefined,
              siret: formData.siret || undefined,
              hourlyRate: formData.hourlyRate || undefined,
              specialties: formData.specialties.length > 0 ? formData.specialties : undefined,
              // Client fields
              addressStreet: formData.addressStreet || undefined,
              addressCity: formData.addressCity || undefined,
              addressPostalCode: formData.addressPostalCode || undefined,
            }),
          });

          const data = await response.json();

          if (!response.ok) {
            setErrors({ general: data.error || 'Erreur lors de l\'inscription.' });
            setIsSubmitting(false);
            return;
          }

          // Store token for auto-login later
          localStorage.setItem('homecare_token', data.token);
          setIsSubmitting(false);
          setIsSuccess(true);

        } catch (err) {
          setIsSubmitting(false);
          setErrors({ general: 'Erreur de connexion au serveur. Vérifiez que le backend est lancé.' });
        }
      }
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const toggleSpecialty = (specId: string) => {
    setFormData((prev) => {
      const exists = prev.specialties.includes(specId);
      const updated = exists
        ? prev.specialties.filter((s) => s !== specId)
        : [...prev.specialties, specId];
      if (errors.specialties && updated.length > 0) {
        setErrors((e) => ({ ...e, specialties: undefined as any }));
      }
      return { ...prev, specialties: updated };
    });
  };

  return (
    <div className="hc-reg-wrapper">
      <div className="hc-reg-container">
        {/* Header */}
        <div className="hc-reg-header">
          <a href="/" className="hc-brand-link">
            <span className="hc-brand-logo-icon">🏠</span>
            <span className="hc-brand-name">Home<span className="hc-brand-accent">Care</span></span>
          </a>
          <h1 className="hc-reg-title">Créer votre compte HomeCare</h1>
          <p className="hc-reg-subtitle">
            Rejoignez notre communauté de clients et d'artisans certifiés.
          </p>
        </div>

        {isSuccess ? (
          <div className="hc-reg-success-card">
            <div className="hc-success-icon">✓</div>
            <h2 className="hc-success-title">Inscription validée avec succès !</h2>
            <p className="hc-success-text">
              {formData.role === 'provider'
                ? 'Votre dossier de prestataire a été transmis à notre équipe de conformité. Nous vérifions vos documents sous 24h ouvrées.'
                : 'Votre compte client est maintenant prêt. Vous pouvez dès à présent réserver votre première prestation.'}
            </p>
            <div className="hc-success-details">
              <div><strong>Nom :</strong> {formData.firstName} {formData.lastName}</div>
              <div><strong>Email :</strong> {formData.email}</div>
              <div><strong>Profil :</strong> {formData.role === 'provider' ? 'Artisan / Prestataire' : 'Particulier / Client'}</div>
            </div>
            <div className="hc-success-actions" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <a href="/login" className="hc-btn hc-btn-primary hc-w-full" style={{ textAlign: 'center', textDecoration: 'none' }}>
                🔐 Se connecter avec mon compte
              </a>
              <a href="/" className="hc-btn hc-btn-secondary hc-w-full" style={{ textAlign: 'center', textDecoration: 'none' }}>
                🏠 Retour à l'accueil
              </a>
            </div>
          </div>
        ) : (
          <div className="hc-reg-card">
            {/* Step Indicator */}
            <div className="hc-stepper">
              <div className={`hc-stepper-item ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
                <div className="hc-step-circle">{step > 1 ? '✓' : '1'}</div>
                <span className="hc-step-label">Rôle</span>
              </div>
              <div className="hc-stepper-line"></div>
              <div className={`hc-stepper-item ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
                <div className="hc-step-circle">{step > 2 ? '✓' : '2'}</div>
                <span className="hc-step-label">Informations</span>
              </div>
              <div className="hc-stepper-line"></div>
              <div className={`hc-stepper-item ${step >= 3 ? 'active' : ''}`}>
                <div className="hc-step-circle">3</div>
                <span className="hc-step-label">
                  {formData.role === 'provider' ? 'Activité & Dossier' : 'Localisation'}
                </span>
              </div>
            </div>

            {/* STEP 1: ROLE SELECTION */}
            {step === 1 && (
              <div className="hc-step-content">
                <h2 className="hc-step-heading">Vous souhaitez utiliser HomeCare en tant que :</h2>
                
                <div className="hc-role-grid">
                  <div
                    className={`hc-role-card ${formData.role === 'client' ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, role: 'client' })}
                  >
                    <div className="hc-role-radio">
                      <span className={`hc-radio-dot ${formData.role === 'client' ? 'checked' : ''}`}></span>
                    </div>
                    <div className="hc-role-icon">👤</div>
                    <h3 className="hc-role-title">Je suis un Client</h3>
                    <p className="hc-role-desc">
                      Je cherche des artisans de confiance pour réparer, installer ou entretenir mon domicile.
                    </p>
                    <ul className="hc-role-benefits">
                      <li>✓ Devis gratuit en ligne</li>
                      <li>✓ Paiement garanti et protégé</li>
                      <li>✓ Dépannage urgent 24/7</li>
                    </ul>
                  </div>

                  <div
                    className={`hc-role-card ${formData.role === 'provider' ? 'selected' : ''}`}
                    onClick={() => setFormData({ ...formData, role: 'provider' })}
                  >
                    <div className="hc-role-radio">
                      <span className={`hc-radio-dot ${formData.role === 'provider' ? 'checked' : ''}`}></span>
                    </div>
                    <div className="hc-role-icon">🛠️</div>
                    <h3 className="hc-role-title">Je suis un Prestataire</h3>
                    <p className="hc-role-desc">
                      Je suis un artisan ou professionnel du bâtiment souhaitant développer ma clientèle locale.
                    </p>
                    <ul className="hc-role-benefits">
                      <li>✓ Opportunités régulières</li>
                      <li>✓ Facturation & paiements automatisés</li>
                      <li>✓ Planning d'intervention flexible</li>
                    </ul>
                  </div>
                </div>

                <div className="hc-step-actions right-only">
                  <button type="button" className="hc-btn hc-btn-primary" onClick={handleNext}>
                    <span>Continuer</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: PERSONAL INFO */}
            {step === 2 && (
              <div className="hc-step-content">
                <h2 className="hc-step-heading">Vos informations personnelles</h2>

                <div className="hc-form-row">
                  <div className="hc-form-group">
                    <label className="hc-label">Prénom *</label>
                    <input
                      type="text"
                      className={`hc-input-reg ${errors.firstName ? 'is-invalid' : ''}`}
                      placeholder="Jean"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    />
                    {errors.firstName && <span className="hc-err-msg">{errors.firstName}</span>}
                  </div>

                  <div className="hc-form-group">
                    <label className="hc-label">Nom *</label>
                    <input
                      type="text"
                      className={`hc-input-reg ${errors.lastName ? 'is-invalid' : ''}`}
                      placeholder="Dupont"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    />
                    {errors.lastName && <span className="hc-err-msg">{errors.lastName}</span>}
                  </div>
                </div>

                <div className="hc-form-row">
                  <div className="hc-form-group">
                    <label className="hc-label">Email professionnel / personnel *</label>
                    <input
                      type="email"
                      className={`hc-input-reg ${errors.email ? 'is-invalid' : ''}`}
                      placeholder="jean.dupont@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                    {errors.email && <span className="hc-err-msg">{errors.email}</span>}
                  </div>

                  <div className="hc-form-group">
                    <label className="hc-label">Numéro de téléphone *</label>
                    <input
                      type="tel"
                      className={`hc-input-reg ${errors.phone ? 'is-invalid' : ''}`}
                      placeholder="06 12 34 56 78"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                    {errors.phone && <span className="hc-err-msg">{errors.phone}</span>}
                  </div>
                </div>

                <div className="hc-form-row">
                  <div className="hc-form-group">
                    <label className="hc-label">Mot de passe *</label>
                    <input
                      type="password"
                      className={`hc-input-reg ${errors.password ? 'is-invalid' : ''}`}
                      placeholder="Au moins 8 caractères"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    {errors.password && <span className="hc-err-msg">{errors.password}</span>}
                  </div>

                  <div className="hc-form-group">
                    <label className="hc-label">Confirmer le mot de passe *</label>
                    <input
                      type="password"
                      className={`hc-input-reg ${errors.confirmPassword ? 'is-invalid' : ''}`}
                      placeholder="Répétez le mot de passe"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    />
                    {errors.confirmPassword && <span className="hc-err-msg">{errors.confirmPassword}</span>}
                  </div>
                </div>

                <div className="hc-form-check-reg">
                  <label className="hc-checkbox-label">
                    <input
                      type="checkbox"
                      checked={formData.termsAccepted}
                      onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                    />
                    <span>
                      J’accepte les{' '}
                      <a href="#cgu" className="hc-link-terms" onClick={(e) => e.preventDefault()}>
                        Conditions Générales d’Utilisation
                      </a>{' '}
                      et la politique de confidentialité.
                    </span>
                  </label>
                  {errors.termsAccepted && <div className="hc-err-msg">{errors.termsAccepted}</div>}
                </div>

                <div className="hc-step-actions">
                  <button type="button" className="hc-btn hc-btn-secondary" onClick={handlePrev}>
                    ← Retour
                  </button>
                  <button type="button" className="hc-btn hc-btn-primary" onClick={handleNext}>
                    Continuer →
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: PROVIDER OR CLIENT SPECIFIC */}
            {step === 3 && (
              <div className="hc-step-content">
                {formData.role === 'provider' ? (
                  <>
                    <h2 className="hc-step-heading">Votre activité professionnelle & conformité</h2>
                    <p className="hc-step-lead">
                      Afin de garantir la sécurité de nos utilisateurs, chaque artisan est rigoureusement vérifié avant mise en ligne.
                    </p>

                    <div className="hc-form-row">
                      <div className="hc-form-group">
                        <label className="hc-label">Raison sociale ou Nom commercial *</label>
                        <input
                          type="text"
                          className={`hc-input-reg ${errors.companyName ? 'is-invalid' : ''}`}
                          placeholder="Ex: Martin Rénovations SAS"
                          value={formData.companyName}
                          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        />
                        {errors.companyName && <span className="hc-err-msg">{errors.companyName}</span>}
                      </div>

                      <div className="hc-form-group">
                        <label className="hc-label">Numéro SIRET (14 chiffres) *</label>
                        <input
                          type="text"
                          maxLength={14}
                          className={`hc-input-reg ${errors.siret ? 'is-invalid' : ''}`}
                          placeholder="12345678900012"
                          value={formData.siret}
                          onChange={(e) => setFormData({ ...formData, siret: e.target.value })}
                        />
                        {errors.siret && <span className="hc-err-msg">{errors.siret}</span>}
                      </div>
                    </div>

                    <div className="hc-form-group">
                      <label className="hc-label">Taux horaire indicatif (€ TTC)</label>
                      <div className="hc-rate-input-box">
                        <input
                          type="number"
                          min="20"
                          max="250"
                          className="hc-input-reg"
                          value={formData.hourlyRate}
                          onChange={(e) => setFormData({ ...formData, hourlyRate: e.target.value })}
                        />
                        <span className="hc-rate-unit">€ / heure</span>
                      </div>
                    </div>

                    <div className="hc-form-group">
                      <label className="hc-label">Vos spécialités professionnelles *</label>
                      {errors.specialties && <div className="hc-err-msg mb-2">{errors.specialties}</div>}
                      <div className="hc-specs-grid">
                        {availableSpecialties.map((spec) => {
                          const isSelected = formData.specialties.includes(spec.id);
                          return (
                            <button
                              key={spec.id}
                              type="button"
                              className={`hc-spec-badge-btn ${isSelected ? 'selected' : ''}`}
                              onClick={() => toggleSpecialty(spec.id)}
                            >
                              <span>{spec.icon}</span>
                              <span>{spec.name}</span>
                              {isSelected && <span className="hc-spec-check">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Document Uploads */}
                    <div className="hc-documents-section">
                      <h3 className="hc-docs-title">Documents justificatifs requis</h3>
                      
                      {/* ── Pièce d'identité ── */}
                      <div className="hc-upload-row">
                        <div className="hc-upload-box">
                          <div className="hc-upload-info">
                            <span className="hc-doc-icon">🪪</span>
                            <div>
                              <div className="hc-doc-name">Pièce d'identité officielle *</div>
                              <div className="hc-doc-sub">
                                {idFileName ? `📄 ${idFileName}` : 'CNI ou Passeport en cours de validité'}
                              </div>
                            </div>
                          </div>
                          <input
                            ref={idFileRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setIdFileName(file.name);
                                setFormData({ ...formData, idFileUploaded: true });
                              }
                            }}
                          />
                          <button
                            type="button"
                            className={`hc-upload-btn ${formData.idFileUploaded ? 'uploaded' : ''}`}
                            onClick={() => idFileRef.current?.click()}
                          >
                            {formData.idFileUploaded ? '✓ Téléversé' : 'Choisir un fichier'}
                          </button>
                        </div>
                        {errors.idFileUploaded && <span className="hc-err-msg">{errors.idFileUploaded}</span>}
                      </div>

                      {/* ── Attestation d'assurance ── */}
                      <div className="hc-upload-row">
                        <div className="hc-upload-box">
                          <div className="hc-upload-info">
                            <span className="hc-doc-icon">📑</span>
                            <div>
                              <div className="hc-doc-name">Attestation d'Assurance Professionnelle *</div>
                              <div className="hc-doc-sub">
                                {insuranceFileName ? `📄 ${insuranceFileName}` : 'Responsabilité Civile Pro ou Décennale'}
                              </div>
                            </div>
                          </div>
                          <input
                            ref={insuranceFileRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setInsuranceFileName(file.name);
                                setFormData({ ...formData, insuranceFileUploaded: true });
                              }
                            }}
                          />
                          <button
                            type="button"
                            className={`hc-upload-btn ${formData.insuranceFileUploaded ? 'uploaded' : ''}`}
                            onClick={() => insuranceFileRef.current?.click()}
                          >
                            {formData.insuranceFileUploaded ? '✓ Téléversé' : 'Choisir un fichier'}
                          </button>
                        </div>
                        {errors.insuranceFileUploaded && <span className="hc-err-msg">{errors.insuranceFileUploaded}</span>}
                      </div>

                      {/* ── KBIS (optionnel) ── */}
                      <div className="hc-upload-row">
                        <div className="hc-upload-box">
                          <div className="hc-upload-info">
                            <span className="hc-doc-icon">🏢</span>
                            <div>
                              <div className="hc-doc-name">Extrait KBIS ou Avis Sirene (optionnel)</div>
                              <div className="hc-doc-sub">
                                {kbisFileName ? `📄 ${kbisFileName}` : 'Moins de 3 mois pour le badge vérifié'}
                              </div>
                            </div>
                          </div>
                          <input
                            ref={kbisFileRef}
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                setKbisFileName(file.name);
                                setFormData({ ...formData, kbisFileUploaded: true });
                              }
                            }}
                          />
                          <button
                            type="button"
                            className={`hc-upload-btn ${formData.kbisFileUploaded ? 'uploaded' : ''}`}
                            onClick={() => kbisFileRef.current?.click()}
                          >
                            {formData.kbisFileUploaded ? '✓ Téléversé' : 'Choisir un fichier'}
                          </button>
                        </div>
                      </div>
                    </div>

                  </>
                ) : (
                  <>
                    <h2 className="hc-step-heading">Votre adresse principale</h2>
                    <p className="hc-step-lead">
                      Indiquez votre adresse pour trouver immédiatement des artisans qualifiés proches de chez vous.
                    </p>

                    <div className="hc-form-group">
                      <label className="hc-label">Rue et numéro de voie *</label>
                      <input
                        type="text"
                        className={`hc-input-reg ${errors.addressStreet ? 'is-invalid' : ''}`}
                        placeholder="14 Rue de la République"
                        value={formData.addressStreet}
                        onChange={(e) => setFormData({ ...formData, addressStreet: e.target.value })}
                      />
                      {errors.addressStreet && <span className="hc-err-msg">{errors.addressStreet}</span>}
                    </div>

                    <div className="hc-form-row">
                      <div className="hc-form-group">
                        <label className="hc-label">Code postal *</label>
                        <input
                          type="text"
                          className={`hc-input-reg ${errors.addressPostalCode ? 'is-invalid' : ''}`}
                          placeholder="75011"
                          value={formData.addressPostalCode}
                          onChange={(e) => setFormData({ ...formData, addressPostalCode: e.target.value })}
                        />
                        {errors.addressPostalCode && <span className="hc-err-msg">{errors.addressPostalCode}</span>}
                      </div>

                      <div className="hc-form-group">
                        <label className="hc-label">Ville *</label>
                        <input
                          type="text"
                          className={`hc-input-reg ${errors.addressCity ? 'is-invalid' : ''}`}
                          placeholder="Paris"
                          value={formData.addressCity}
                          onChange={(e) => setFormData({ ...formData, addressCity: e.target.value })}
                        />
                        {errors.addressCity && <span className="hc-err-msg">{errors.addressCity}</span>}
                      </div>
                    </div>
                  </>
                )}

                {errors.general && (
                  <div style={{ background: '#fee2e2', color: '#dc2626', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px', fontSize: '14px' }}>
                    ⚠️ {errors.general}
                  </div>
                )}

                <div className="hc-step-actions">
                  <button type="button" className="hc-btn hc-btn-secondary" onClick={handlePrev} disabled={isSubmitting}>
                    ← Retour
                  </button>
                  <button type="button" className="hc-btn hc-btn-primary" onClick={handleNext} disabled={isSubmitting}>
                    {isSubmitting ? 'Inscription en cours...' : 'Finaliser mon inscription ✓'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="hc-reg-footer">
          <p>
            Vous possédez déjà un compte ?{' '}
            <a href="/login" className="hc-link-highlight">
              Connectez-vous ici
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
