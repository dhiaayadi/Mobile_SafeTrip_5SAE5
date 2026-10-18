import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './UserProfile.css';
import type { User } from '../../types';

export const UserProfile: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);

  const [user, setUser] = useState<User>(() => ({
    id: currentUser?.id || 'usr-1049',
    name: currentUser?.name || `${currentUser?.firstName || 'Thomas'} ${currentUser?.lastName || 'Dubois'}`,
    email: currentUser?.email || 'client@homecare.com',
    phone: currentUser?.phone || '06 45 89 12 30',
    role: currentUser?.role || 'client',
    avatarUrl: currentUser?.avatar || '👨‍💼',
    address: {
      street: '28 Rue de la Paix',
      city: 'Paris',
      postalCode: '75002',
      country: 'France'
    },
    notifications: {
      push: true,
      email: true,
      sms: false
    },
    createdAt: currentUser?.createdAt || '12 Janvier 2024'
  }));

  // Edit avatar state
  const [avatarEmoji, setAvatarEmoji] = useState(user.avatarUrl || '👨‍💼');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  // Form states
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [street, setStreet] = useState(user.address?.street || '');
  const [city, setCity] = useState(user.address?.city || '');
  const [postalCode, setPostalCode] = useState(user.address?.postalCode || '');

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Notification toggles
  const [pushNotif, setPushNotif] = useState(user.notifications?.push ?? true);
  const [emailNotif, setEmailNotif] = useState(user.notifications?.email ?? true);
  const [smsNotif, setSmsNotif] = useState(user.notifications?.sms ?? false);

  // Profile save feedback
  const [profileSaved, setProfileSaved] = useState(false);

  // Delete modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('');

  const avatarChoices = ['👨‍💼', '👩‍💼', '👨‍🔧', '👩‍🔧', '🧑‍💻', '👩‍🎨', '🧔', '👱‍♀️', '🧑', '🏡'];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setUser({
      ...user,
      name,
      email,
      phone,
      avatarUrl: avatarEmoji,
      address: {
        street,
        city,
        postalCode,
        country: 'France'
      },
      notifications: {
        push: pushNotif,
        email: emailNotif,
        sms: smsNotif
      }
    });

    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 3000);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess(false);

    if (!currentPassword) {
      setPasswordError('Veuillez renseigner votre mot de passe actuel.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Le nouveau mot de passe doit comporter au moins 8 caractères.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setPasswordSuccess(true);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setTimeout(() => setPasswordSuccess(false), 4000);
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmationInput.toLowerCase() === 'supprimer') {
      alert('Votre compte a été supprimé. Vous allez être redirigé vers l’accueil.');
      setShowDeleteModal(false);
    } else {
      alert('Veuillez taper "SUPPRIMER" pour confirmer.');
    }
  };

  return (
    <div className="hc-profile-page">
      <div className="hc-profile-container">
        {/* Header Breadcrumb / Title */}
        <div className="hc-profile-top">
          <div className="hc-profile-title-group">
            <h1 className="hc-profile-heading">Mon Profil & Sécurité</h1>
            <p className="hc-profile-sub">
              Gérez vos données personnelles, vos accès sécurisés et vos préférences d'alerte.
            </p>
          </div>
          <span className="hc-member-since">Membre depuis le {user.createdAt}</span>
        </div>

        {profileSaved && (
          <div className="hc-toast-banner">
            <span className="hc-toast-icon">✓</span>
            <span>Vos informations ont été enregistrées avec succès !</span>
          </div>
        )}

        <div className="hc-profile-grid">
          {/* Left Column: Avatar & Summary */}
          <div className="hc-profile-sidebar">
            <div className="hc-card hc-avatar-card">
              <div className="hc-avatar-frame">
                <span className="hc-avatar-display">{avatarEmoji}</span>
                <button
                  type="button"
                  className="hc-avatar-edit-btn"
                  title="Modifier l'avatar"
                  onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                >
                  ✏️
                </button>
              </div>

              {showAvatarPicker && (
                <div className="hc-avatar-picker-dropdown">
                  <div className="hc-avatar-picker-title">Choisir un avatar :</div>
                  <div className="hc-avatar-grid">
                    {avatarChoices.map((emo, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="hc-emoji-choice-btn"
                        onClick={() => {
                          setAvatarEmoji(emo);
                          setShowAvatarPicker(false);
                        }}
                      >
                        {emo}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <h2 className="hc-user-name">{name}</h2>
              <div className="hc-user-role-badge">
                {user.role === 'client' ? 'Client Vérifié' : 'Prestataire Agréé'}
              </div>
              <p className="hc-user-email">{email}</p>
              <div className="hc-profile-summary-items">
                <div className="hc-summary-item">
                  <span className="hc-summary-label">Téléphone :</span>
                  <span className="hc-summary-val">{phone}</span>
                </div>
                <div className="hc-summary-item">
                  <span className="hc-summary-label">Ville :</span>
                  <span className="hc-summary-val">{city || 'Non renseignée'}</span>
                </div>
              </div>
            </div>

            {/* Quick shortcuts */}
            <div className="hc-card hc-quick-links-card">
              <h3 className="hc-card-mini-title">Accès Rapide</h3>
              <ul className="hc-quick-links-list">
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/bookings')}
                    className="hc-quick-link"
                    style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit', padding: 0 }}
                  >
                    <span>📅 Mes Réservations</span>
                    <span className="hc-quick-arrow">→</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate('/booking/new')}
                    className="hc-quick-link"
                    style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit', padding: 0 }}
                  >
                    <span>➕ Nouvelle Intervention</span>
                    <span className="hc-quick-arrow">→</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Right Column: Forms & Settings */}
          <div className="hc-profile-main">
            {/* 1. Informations Personnelles */}
            <div className="hc-card hc-settings-card">
              <div className="hc-card-header">
                <div className="hc-card-icon">👤</div>
                <div>
                  <h2 className="hc-card-title">Informations Personnelles</h2>
                  <p className="hc-card-desc">Modifiez vos coordonnées de contact et votre adresse.</p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="hc-profile-form">
                <div className="hc-fields-row">
                  <div className="hc-field">
                    <label className="hc-field-label">Nom complet</label>
                    <input
                      type="text"
                      className="hc-field-input"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="hc-field">
                    <label className="hc-field-label">Numéro de mobile</label>
                    <input
                      type="tel"
                      className="hc-field-input"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="hc-field">
                  <label className="hc-field-label">Adresse email (identifiant)</label>
                  <input
                    type="email"
                    className="hc-field-input"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div className="hc-field">
                  <label className="hc-field-label">Adresse de facturation & d'intervention</label>
                  <input
                    type="text"
                    className="hc-field-input"
                    value={street}
                    placeholder="Numéro et nom de rue"
                    onChange={(e) => setStreet(e.target.value)}
                  />
                </div>

                <div className="hc-fields-row">
                  <div className="hc-field">
                    <label className="hc-field-label">Code postal</label>
                    <input
                      type="text"
                      className="hc-field-input"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                    />
                  </div>
                  <div className="hc-field">
                    <label className="hc-field-label">Ville</label>
                    <input
                      type="text"
                      className="hc-field-input"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                </div>

                <div className="hc-form-actions">
                  <button type="submit" className="hc-btn hc-btn-primary">
                    Enregistrer les modifications
                  </button>
                </div>
              </form>
            </div>

            {/* 2. Mot de Passe & Sécurité */}
            <div className="hc-card hc-settings-card">
              <div className="hc-card-header">
                <div className="hc-card-icon">🔒</div>
                <div>
                  <h2 className="hc-card-title">Sécurité du Compte</h2>
                  <p className="hc-card-desc">Changez régulièrement votre mot de passe pour protéger vos accès.</p>
                </div>
              </div>

              {passwordSuccess && (
                <div className="hc-alert hc-alert-success">
                  ✓ Votre mot de passe a été mis à jour avec succès.
                </div>
              )}
              {passwordError && (
                <div className="hc-alert hc-alert-danger">
                  ⚠️ {passwordError}
                </div>
              )}

              <form onSubmit={handleChangePassword} className="hc-profile-form">
                <div className="hc-field">
                  <label className="hc-field-label">Mot de passe actuel</label>
                  <input
                    type="password"
                    className="hc-field-input"
                    value={currentPassword}
                    placeholder="••••••••"
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>

                <div className="hc-fields-row">
                  <div className="hc-field">
                    <label className="hc-field-label">Nouveau mot de passe</label>
                    <input
                      type="password"
                      className="hc-field-input"
                      value={newPassword}
                      placeholder="Min. 8 caractères"
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="hc-field">
                    <label className="hc-field-label">Confirmer le nouveau mot de passe</label>
                    <input
                      type="password"
                      className="hc-field-input"
                      value={confirmNewPassword}
                      placeholder="Répétez le mot de passe"
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                    />
                  </div>
                </div>

                <div className="hc-form-actions">
                  <button type="submit" className="hc-btn hc-btn-secondary">
                    Mettre à jour le mot de passe
                  </button>
                </div>
              </form>
            </div>

            {/* 3. Préférences de Notification */}
            <div className="hc-card hc-settings-card">
              <div className="hc-card-header">
                <div className="hc-card-icon">🔔</div>
                <div>
                  <h2 className="hc-card-title">Préférences de Notification</h2>
                  <p className="hc-card-desc">Choisissez la manière dont nous vous informons de vos interventions.</p>
                </div>
              </div>

              <div className="hc-toggles-list">
                <div className="hc-toggle-row">
                  <div className="hc-toggle-info">
                    <div className="hc-toggle-title">Notifications Push sur navigateur</div>
                    <div className="hc-toggle-sub">Alertes instantanées lors d'une acceptation de réservation</div>
                  </div>
                  <label className="hc-switch">
                    <input
                      type="checkbox"
                      checked={pushNotif}
                      onChange={(e) => setPushNotif(e.target.checked)}
                    />
                    <span className="hc-slider"></span>
                  </label>
                </div>

                <div className="hc-toggle-row">
                  <div className="hc-toggle-info">
                    <div className="hc-toggle-title">Emails de confirmation et factures</div>
                    <div className="hc-toggle-sub">Réception des devis, factures et récapitulatifs complets</div>
                  </div>
                  <label className="hc-switch">
                    <input
                      type="checkbox"
                      checked={emailNotif}
                      onChange={(e) => setEmailNotif(e.target.checked)}
                    />
                    <span className="hc-slider"></span>
                  </label>
                </div>

                <div className="hc-toggle-row">
                  <div className="hc-toggle-info">
                    <div className="hc-toggle-title">SMS d'urgence & rappels d'intervention</div>
                    <div className="hc-toggle-sub">Rappel 1 heure avant l'arrivée du professionnel chez vous</div>
                  </div>
                  <label className="hc-switch">
                    <input
                      type="checkbox"
                      checked={smsNotif}
                      onChange={(e) => setSmsNotif(e.target.checked)}
                    />
                    <span className="hc-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            {/* 4. Danger Zone: Suppression de compte */}
            <div className="hc-card hc-danger-zone-card">
              <div className="hc-card-header">
                <div className="hc-card-icon danger">🗑️</div>
                <div>
                  <h2 className="hc-card-title danger-title">Zone de Danger</h2>
                  <p className="hc-card-desc">Suppression définitive de votre compte et de vos données associées.</p>
                </div>
              </div>

              <div className="hc-danger-content">
                <p className="hc-danger-text">
                  La suppression de compte est irréversible. Toutes vos réservations passées, factures et avis seront anonymisés conformément au RGPD.
                </p>
                <button
                  type="button"
                  className="hc-btn hc-btn-danger"
                  onClick={() => setShowDeleteModal(true)}
                >
                  Supprimer mon compte
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="hc-modal-backdrop">
            <div className="hc-modal-dialog">
              <div className="hc-modal-header">
                <span className="hc-modal-icon">⚠️</span>
                <h3 className="hc-modal-title">Confirmer la suppression</h3>
              </div>
              <p className="hc-modal-body">
                Êtes-vous certain de vouloir supprimer définitivement votre compte HomeCare ? Pour confirmer, veuillez saisir <strong>SUPPRIMER</strong> ci-dessous :
              </p>
              <input
                type="text"
                className="hc-modal-input"
                placeholder="Tapez SUPPRIMER"
                value={deleteConfirmationInput}
                onChange={(e) => setDeleteConfirmationInput(e.target.value)}
              />
              <div className="hc-modal-actions">
                <button
                  type="button"
                  className="hc-btn hc-btn-secondary"
                  onClick={() => setShowDeleteModal(false)}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  className="hc-btn hc-btn-danger"
                  onClick={handleDeleteAccount}
                >
                  Confirmer la suppression
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
