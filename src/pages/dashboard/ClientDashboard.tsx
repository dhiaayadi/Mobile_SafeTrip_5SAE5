import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import { trackingApi, type InterventionTracking } from '../../services/homecareApi';
import { BioAssistantModal } from '../../components/ai/BioAssistantModal';
import './ClientDashboard.css';

const STATUS_LABELS: Record<string, string> = {
  CONFIRMEE: 'Réservation confirmée',
  EN_ROUTE: 'Prestataire en route',
  ARRIVE: 'Arrivé sur place',
  EN_COURS: 'Intervention en cours',
  TERMINEE: 'Mission terminée',
  ANNULEE: 'Annulée',
};

const STATUS_COLORS: Record<string, { bg: string; color: string; border: string }> = {
  CONFIRMEE: { bg: '#EFF6FF', color: '#2563EB', border: '#BFDBFE' },
  EN_ROUTE:  { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
  ARRIVE:    { bg: '#F5F3FF', color: '#7C3AED', border: '#DDD6FE' },
  EN_COURS:  { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' },
  TERMINEE:  { bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0' },
  ANNULEE:   { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA' },
};

const STATUS_ICONS: Record<string, string> = {
  CONFIRMEE: '✅',
  EN_ROUTE:  '🚗',
  ARRIVE:    '📍',
  EN_COURS:  '⚙️',
  TERMINEE:  '🎉',
  ANNULEE:   '❌',
};

export const ClientDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);

  // Recuperation dynamique de l'utilisateur connecte
  let savedUser: any = null;
  try {
    const raw = localStorage.getItem('homecare_active_user') || localStorage.getItem('homecare_user');
    if (raw) savedUser = JSON.parse(raw);
  } catch {}

  const activeUser = currentUser || savedUser;

  // Calcul du nom complet (ex: Eya Hermi)
  const clientName =
    activeUser?.name ||
    [activeUser?.firstName, activeUser?.lastName].filter(Boolean).join(' ') ||
    activeUser?.email?.split('@')[0] ||
    'Client';

  const user = {
    name: clientName,
    email: activeUser?.email || 'client@homecare.com',
    avatar: activeUser?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=120&q=80',
    unreadMessages: 2,
  };

  // ─── État : dernière intervention récupérée depuis l'API ─────────────────
  const [latestIntervention, setLatestIntervention] = useState<InterventionTracking | null>(null);
  const [loadingIntervention, setLoadingIntervention] = useState(true);
  const [isBioModalOpen, setIsBioModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const fetchLatest = async () => {
      try {
        const all = await trackingApi.getAllInterventions();
        if (cancelled) return;

        if (!all || !Array.isArray(all) || all.length === 0) {
          setLatestIntervention(null);
          setLoadingIntervention(false);
          return;
        }

        // Filtrer par client connecté (email ou id)
        const clientEmail = activeUser?.email?.toLowerCase();
        const clientId = activeUser?.id ? String(activeUser.id) : null;

        let clientInterventions = all.filter((iv) => {
          const matchEmail = clientEmail && iv.clientEmail?.toLowerCase() === clientEmail;
          const matchId = clientId && String(iv.clientId) === clientId;
          return matchEmail || matchId;
        });

        // Si aucune intervention ne correspond à CE compte → afficher vide
        if (clientInterventions.length === 0) {
          setLatestIntervention(null);
          return;
        }

        // Trier par date décroissante → garder la toute dernière
        clientInterventions.sort((a, b) => {
          const dateA = new Date(a.updatedAt || a.scheduledAt || 0).getTime();
          const dateB = new Date(b.updatedAt || b.scheduledAt || 0).getTime();
          return dateB - dateA;
        });

        setLatestIntervention(clientInterventions[0]);
      } catch (err) {
        console.error('Erreur chargement interventions:', err);
        setLatestIntervention(null);
      } finally {
        if (!cancelled) setLoadingIntervention(false);
      }
    };

    fetchLatest();
    // Rafraîchissement toutes les 10 s pour rester à jour
    const interval = setInterval(fetchLatest, 10000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [activeUser?.email, activeUser?.id]);

  // Helpers affichage statut
  const ivStatus = latestIntervention?.status || 'CONFIRMEE';
  const ivColors = STATUS_COLORS[ivStatus] || STATUS_COLORS.CONFIRMEE;

  const formatScheduledDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleString('fr-FR', {
        weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit',
      });
    } catch { return dateStr; }
  };

  const recentActivities = [
    { time: 'Il y a 15 min', desc: 'Votre prestataire a pris la route vers votre domicile.' },
    { time: 'Il y a 45 min', desc: 'Paiement sécurisé placé sous séquestre.' },
    { time: 'Hier à 18:20', desc: 'Avis 5 étoiles publié pour Sophie Laurent (Ménage).' },
    { time: '12 Octobre', desc: 'Facture #F-2026-088 disponible en téléchargement.' },
  ];

  const recommendedCategories = [
    { icon: '🔧', name: 'Plomberie & Chauffage', desc: "Dépannage d'urgence, fuites, robinetterie, chauffe-eau." },
    { icon: '🧹', name: 'Ménage & Entretien', desc: 'Ménage à domicile, repassage, nettoyage vitres.' },
    { icon: '⚡', name: 'Electricité & Tableau', desc: 'Mise aux normes, prises, luminaires, diagnostic panne.' },
    { icon: '🌿', name: 'Jardinage & Espaces Verts', desc: 'Tonte de gazon, taille de haies, entretien régulier.' },
  ];

  return (
    <div className="client-dash-container">
      {/* Welcome Banner */}
      <div className="client-welcome-banner">
        <div>
          <h1 className="banner-title">Bonjour, {clientName} 👋</h1>
          <p className="banner-subtitle">
            Aujourd'hui •{' '}
            {loadingIntervention
              ? 'Chargement de vos interventions...'
              : latestIntervention
              ? `Dernière intervention : ${STATUS_LABELS[ivStatus] || ivStatus}`
              : 'Aucune intervention en cours'}
          </p>
        </div>
        <div className="banner-right-badge">
          <span>🛡️</span>
          <span>Compte Protégé & Garantie Décennale Active</span>
        </div>
      </div>

      {/* Quick Action Tiles */}
      <div className="client-quick-actions">
        <div
          className="quick-action-tile"
          onClick={() => navigate('/booking/new')}
        >
          <div className="action-tile-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
            ➕
          </div>
          <div>
            <div className="action-tile-title">Nouvelle Demande</div>
            <div className="action-tile-desc">Trouver un artisan qualifie</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/bookings')}
        >
          <div className="action-tile-icon" style={{ background: '#ECFDF5', color: '#10B981' }}>
            📅
          </div>
          <div>
            <div className="action-tile-title">Mes Reservations</div>
            <div className="action-tile-desc">2 missions programmees</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/chat/1')}
        >
          {user.unreadMessages > 0 && (
            <span className="action-tile-badge">{user.unreadMessages}</span>
          )}
          <div className="action-tile-icon" style={{ background: '#FFFBEB', color: '#F59E0B' }}>
            💬
          </div>
          <div>
            <div className="action-tile-title">Messages</div>
            <div className="action-tile-desc">2 nouveaux messages</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => navigate('/profile')}
        >
          <div className="action-tile-icon" style={{ background: '#F3F4F6', color: '#4B5563' }}>
            👤
          </div>
          <div>
            <div className="action-tile-title">Mon Profil</div>
            <div className="action-tile-desc">Moyens de paiement & adresses</div>
          </div>
        </div>

        <div
          className="quick-action-tile"
          onClick={() => setIsBioModalOpen(true)}
          style={{ borderColor: '#a7f3d0', background: '#f0fdf4' }}
        >
          <div className="action-tile-icon" style={{ background: '#dcfce7', color: '#059669' }}>
            ✨
          </div>
          <div>
            <div className="action-tile-title" style={{ color: '#065f46' }}>Assistant Bio IA (1B)</div>
            <div className="action-tile-desc">Générateur Gemini & Benchmark</div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Grid */}
      <div className="client-main-grid">
        {/* Left: Suivi Direct — Dernière Intervention uniquement */}
        <div className="client-section-card">
          <div className="section-head-row">
            <h2>📍 Suivi Direct — Dernière Intervention</h2>
            <button className="link-all-btn" onClick={() => navigate('/bookings')}>
              Historique →
            </button>
          </div>

          <div className="active-bookings-list">
            {loadingIntervention ? (
              <div className="booking-item-card" style={{ padding: '28px', textAlign: 'center' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <div style={{
                    width: 42, height: 42, borderRadius: '50%',
                    background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%',
                  }} />
                  <p style={{ margin: 0, color: '#9CA3AF', fontSize: '0.88rem' }}>
                    Connexion au suivi en direct...
                  </p>
                </div>
              </div>
            ) : latestIntervention ? (
              /* ── Carte de la DERNIÈRE intervention uniquement ── */
              <div className="booking-item-card" style={{
                border: `2px solid ${ivColors.border}`,
                borderRadius: 14,
                background: ['EN_ROUTE','ARRIVE','EN_COURS'].includes(ivStatus)
                  ? `linear-gradient(135deg,#ffffff 0%,${ivColors.bg} 100%)`
                  : '#ffffff',
                overflow: 'hidden',
                position: 'relative',
              }}>
                {/* Badge "Dernière demande" */}
                <div style={{
                  position: 'absolute', top: 10, right: 12,
                  background: '#F3F4F6', color: '#6B7280',
                  fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px',
                  borderRadius: 999, letterSpacing: 0.3,
                }}>Dernière demande</div>

                <div className="booking-main-info" style={{ paddingRight: 100 }}>
                  <img
                    src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
                    alt={latestIntervention.providerName}
                    className="booking-prov-img"
                  />
                  <div style={{ flex: 1 }}>
                    <div className="booking-item-title">
                      {latestIntervention.serviceTitle ||
                        `Prestation de ${latestIntervention.serviceCategory || latestIntervention.specialty || 'service à domicile'}`}
                    </div>
                    <div className="booking-item-sub">
                      Avec <strong>{latestIntervention.providerName}</strong>
                      {latestIntervention.scheduledAt && (
                        <span style={{ color: '#6B7280' }}>
                          {' '}• {formatScheduledDate(latestIntervention.scheduledAt)}
                        </span>
                      )}
                    </div>
                    {latestIntervention.address && (
                      <div style={{ fontSize: '0.8rem', color: '#6B7280', marginTop: 3 }}>
                        📍 {latestIntervention.address}
                      </div>
                    )}
                    {/* Badge statut dynamique */}
                    <div style={{ marginTop: 8 }}>
                      <span style={{
                        background: ivColors.bg, color: ivColors.color,
                        border: `1px solid ${ivColors.border}`,
                        fontSize: '0.75rem', fontWeight: 700,
                        padding: '4px 12px', borderRadius: 9999,
                        display: 'inline-flex', alignItems: 'center', gap: 5,
                      }}>
                        {['EN_ROUTE','ARRIVE','EN_COURS'].includes(ivStatus) && (
                          <span style={{
                            width: 7, height: 7, borderRadius: '50%',
                            background: ivColors.color, display: 'inline-block',
                          }} />
                        )}
                        {STATUS_ICONS[ivStatus]} {STATUS_LABELS[ivStatus] || ivStatus}
                      </span>
                    </div>
                    {/* ETA si en route */}
                    {ivStatus === 'EN_ROUTE' && latestIntervention.etaMinutes != null && (
                      <div style={{ marginTop: 8, fontSize: '0.82rem', color: '#B45309', fontWeight: 600 }}>
                        ⏱️ Arrivée estimée : <strong>{latestIntervention.etaMinutes} min</strong>
                        {latestIntervention.distanceRemainingKm != null && (
                          <span> • {latestIntervention.distanceRemainingKm.toFixed(1)} km restants</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="booking-cta-box" style={{ paddingTop: 12 }}>
                  {ivStatus !== 'TERMINEE' && ivStatus !== 'ANNULEE' ? (
                    <button
                      className="btn-track-booking"
                      onClick={() => {
                        const targetId = latestIntervention.interventionCode || latestIntervention.bookingId || latestIntervention.id;
                        navigate(`/tracking/${targetId}`);
                      }}
                      style={{ background: 'linear-gradient(135deg,#2563EB 0%,#1D4ED8 100%)', boxShadow: '0 4px 12px rgba(37,99,235,0.3)' }}
                    >
                      📍 Suivre en direct
                    </button>
                  ) : ivStatus === 'TERMINEE' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <button
                        className="btn-track-booking"
                        onClick={() => navigate(`/payment/${latestIntervention.interventionCode || latestIntervention.id}`)}
                        style={{ background: 'linear-gradient(135deg,#10B981 0%,#059669 100%)' }}
                      >
                        💳 Débloquer paiement
                      </button>
                      <button
                        className="btn-track-booking"
                        onClick={() => navigate(`/review/${latestIntervention.interventionCode || latestIntervention.bookingId || latestIntervention.id}`)}
                        style={{ background: 'linear-gradient(135deg,#F59E0B 0%,#D97706 100%)' }}
                      >
                        ⭐ Laisser un avis
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn-track-booking"
                      onClick={() => navigate('/booking/new')}
                      style={{ background: 'linear-gradient(135deg,#6B7280 0%,#4B5563 100%)' }}
                    >
                      ➕ Nouvelle demande
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Aucune intervention */
              <div style={{
                textAlign: 'center', padding: '32px 20px',
                background: '#F9FAFB', borderRadius: 14, border: '2px dashed #E5E7EB',
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🏠</div>
                <div style={{ fontWeight: 700, color: '#374151', marginBottom: 6 }}>Aucune intervention en cours</div>
                <p style={{ color: '#6B7280', fontSize: '0.88rem', margin: '0 0 16px 0' }}>
                  Faites votre première demande et suivez votre artisan en temps réel !
                </p>
                <button
                  className="btn-track-booking"
                  onClick={() => navigate('/booking/new')}
                  style={{ background: 'linear-gradient(135deg,#2563EB 0%,#1D4ED8 100%)' }}
                >
                  ➕ Faire une demande
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Activity Timeline */}
        <div className="client-section-card">
          <div className="section-head-row">
            <h2>Activité Récente</h2>
          </div>

          <div className="client-activity-list">
            {recentActivities.map((act, idx) => (
              <div key={idx} className="activity-node">
                <div className="activity-dot"></div>
                <div className="activity-time">{act.time}</div>
                <div className="activity-desc">{act.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Services Section */}
      <div className="client-section-card">
        <div className="section-head-row">
          <h2>Services Recommandés près de chez vous</h2>
          <button className="link-all-btn" onClick={() => navigate('/booking/new')}>
            Tous les services →
          </button>
        </div>

        <div className="recommended-categories-grid">
          {recommendedCategories.map((cat, i) => (
            <div key={i} className="rec-category-card">
              <div className="rec-cat-icon">{cat.icon}</div>
              <div className="rec-cat-title">{cat.name}</div>
              <div className="rec-cat-desc">{cat.desc}</div>
              <button className="rec-book-btn" onClick={() => navigate('/booking/new')}>
                Réserver
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Module 1B : Modal Assistant Bio IA & Benchmark */}
      <BioAssistantModal
        isOpen={isBioModalOpen}
        onClose={() => setIsBioModalOpen(false)}
        initialData={{
          job: 'Prestataire HomeCare',
          experience: '5 ans d\'expérience',
          specialties: ['Interventions à domicile', 'Maintenance'],
          zone: 'Zone d\'intervention locale',
          currentBio: 'Prestataire de confiance certifié sur HomeCare.'
        }}
      />
    </div>
  );
};