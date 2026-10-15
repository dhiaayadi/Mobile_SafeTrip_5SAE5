import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './Login.css';

interface FormErrors {
  email?: string;
  password?: string;
  general?: string;
}

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmittedSuccess, setIsSubmittedSuccess] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const validate = (): boolean => {
    const newErrors: FormErrors = {};

    if (!email.trim()) {
      newErrors.email = 'L’adresse email est obligatoire.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Veuillez saisir une adresse email valide.';
    }

    if (!password) {
      newErrors.password = 'Le mot de passe est obligatoire.';
    } else if (password.length < 6) {
      newErrors.password = 'Le mot de passe doit comporter au moins 6 caractères.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    setErrors({});

    // Mock authentication with role detection
    setTimeout(() => {
      setIsLoading(false);
      if (email === 'erreur@test.fr') {
        setErrors({ general: 'Identifiants incorrects. Veuillez réessayer.' });
      } else {
        // Detect role from email
        let role = 'client';
        if (email.includes('admin')) role = 'admin';
        else if (email.includes('pro') || email.includes('prestataire')) role = 'prestataire';

        login(role);
        setIsSubmittedSuccess(true);

        // Redirect after short delay
        setTimeout(() => {
          if (role === 'admin') navigate('/admin');
          else if (role === 'prestataire') navigate('/provider/dashboard');
          else navigate('/dashboard');
        }, 1200);
      }
    }, 1000);
  };

  const handleOAuthLogin = (provider: 'Google' | 'Facebook') => {
    alert(`Connexion avec ${provider} en cours... (Environnement de démonstration)`);
  };

  return (
    <div className="hc-auth-wrapper">
      <div className="hc-auth-container">
        {/* Brand Header */}
        <div className="hc-auth-brand">
          <a href="/" className="hc-brand-link">
            <span className="hc-brand-logo-icon">🏠</span>
            <span className="hc-brand-name">Home<span className="hc-brand-accent">Care</span></span>
          </a>
          <h1 className="hc-auth-title">Bon retour parmi nous</h1>
          <p className="hc-auth-subtitle">
            Accédez à vos réservations, messages et devis en un instant.
          </p>
        </div>

        {isSubmittedSuccess ? (
          <div className="hc-auth-success-card">
            <div className="hc-success-icon">✓</div>
            <h2 className="hc-success-title">Connexion réussie !</h2>
            <p className="hc-success-text">
              Bienvenue sur votre espace HomeCare. Redirection en cours...
            </p>
            <a href="/bookings" className="hc-btn hc-btn-primary hc-w-full">
              Accéder à mes réservations
            </a>
          </div>
        ) : (
          <div className="hc-auth-card">
            {errors.general && (
              <div className="hc-alert hc-alert-danger">
                <span className="hc-alert-icon">⚠️</span>
                <span>{errors.general}</span>
              </div>
            )}

            {/* OAuth Buttons */}
            <div className="hc-oauth-buttons">
              <button
                type="button"
                className="hc-oauth-btn hc-oauth-google"
                onClick={() => handleOAuthLogin('Google')}
              >
                <svg className="hc-oauth-svg" viewBox="0 0 24 24" width="20" height="20">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continuer avec Google</span>
              </button>

              <button
                type="button"
                className="hc-oauth-btn hc-oauth-facebook"
                onClick={() => handleOAuthLogin('Facebook')}
              >
                <svg className="hc-oauth-svg" viewBox="0 0 24 24" width="20" height="20" fill="#1877F2">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>Continuer avec Facebook</span>
              </button>
            </div>

            <div className="hc-auth-divider">
              <span>ou avec votre email</span>
            </div>

            {/* Email Form */}
            <form onSubmit={handleSubmit} noValidate className="hc-auth-form">
              <div className="hc-form-group">
                <label className="hc-label" htmlFor="login-email">
                  Adresse email
                </label>
                <div className="hc-input-box">
                  <span className="hc-input-icon">✉️</span>
                  <input
                    id="login-email"
                    type="email"
                    className={`hc-input ${errors.email ? 'is-invalid' : ''}`}
                    placeholder="jean.dupont@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors({ ...errors, email: undefined });
                    }}
                  />
                </div>
                {errors.email && <p className="hc-error-text">{errors.email}</p>}
              </div>

              <div className="hc-form-group">
                <div className="hc-label-row">
                  <label className="hc-label" htmlFor="login-password">
                    Mot de passe
                  </label>
                  <a href="#forgot" className="hc-link-small" onClick={(e) => {
                    e.preventDefault();
                    alert('Lien de réinitialisation envoyé à votre adresse email (Démonstration).');
                  }}>
                    Mot de passe oublié ?
                  </a>
                </div>
                <div className="hc-input-box">
                  <span className="hc-input-icon">🔒</span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`hc-input ${errors.password ? 'is-invalid' : ''}`}
                    placeholder="Votre mot de passe"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors({ ...errors, password: undefined });
                    }}
                  />
                  <button
                    type="button"
                    className="hc-password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Masquer' : 'Afficher'}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
                {errors.password && <p className="hc-error-text">{errors.password}</p>}
              </div>

              <div className="hc-form-check">
                <label className="hc-checkbox-label">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Se souvenir de moi pendant 30 jours</span>
                </label>
              </div>

              <button
                type="submit"
                className="hc-btn hc-btn-primary hc-w-full hc-btn-auth"
                disabled={isLoading}
              >
                {isLoading ? (
                  <span className="hc-spinner-text">Connexion en cours...</span>
                ) : (
                  <span>Se connecter</span>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Footer info */}
        <div className="hc-auth-footer">
          <p>
            Vous n'avez pas encore de compte ?{' '}
            <a href="/register" className="hc-link-highlight">
              Créer un compte gratuitement
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
