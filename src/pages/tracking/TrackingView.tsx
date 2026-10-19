import React, { useState, useEffect, useCallback, useRef, useContext } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext";
import {
  wsService,
  trackingApi,
  notificationsApi,
  photosApi,
  type InterventionTracking,
  type InterventionStatus,
  type BackendNotification,
  type NotificationPreference,
  type InterventionPhoto,
} from "../../services/homecareApi";
import "./TrackingView.css";

const STATUS_LABELS: Record<InterventionStatus, string> = {
  CONFIRMEE: "Réservation confirmée",
  EN_ROUTE: "Prestataire en route",
  ARRIVE: "Arrivé sur place",
  EN_COURS: "Intervention en cours",
  TERMINEE: "Mission terminée",
  ANNULEE: "Annulée",
};

const STATUS_COLORS: Record<InterventionStatus, string> = {
  CONFIRMEE: "#2563EB",
  EN_ROUTE: "#F59E0B",
  ARRIVE: "#8B5CF6",
  EN_COURS: "#0EA5E9",
  TERMINEE: "#10B981",
  ANNULEE: "#EF4444",
};

const STEPS: InterventionStatus[] = [
  "CONFIRMEE",
  "EN_ROUTE",
  "ARRIVE",
  "EN_COURS",
  "TERMINEE",
];

export const TrackingView: React.FC = () => {
  const { interventionId } = useParams<{ interventionId?: string }>();
  const navigate = useNavigate();
  const intId: number | string = interventionId && interventionId.trim() ? interventionId.trim() : 1;

  const { user } = useContext(AuthContext);
  const isProvider = user?.role === "prestataire" || user?.role === "provider";

  const [tracking, setTracking] = useState<InterventionTracking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [liveEta, setLiveEta] = useState<number | null>(null);
  const [liveDistance, setLiveDistance] = useState<number | null>(null);
  const [recentNotifs, setRecentNotifs] = useState<BackendNotification[]>([]);
  const [prefs, setPrefs] = useState<NotificationPreference | null>(null);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const prevStatusRef = useRef<string | null>(null);

  // Photos state
  const [photos, setPhotos] = useState<InterventionPhoto[]>([]);
  const [localPreviews, setLocalPreviews] = useState<Record<string, string>>({});
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [selectedPhotoType, setSelectedPhotoType] = useState<"AVANT" | "APRES">("AVANT");
  const [photoCaption, setPhotoCaption] = useState("");
  const [selectedPreviewPhoto, setSelectedPreviewPhoto] = useState<InterventionPhoto | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedPhotoTypeRef = useRef<"AVANT" | "APRES">("AVANT");

  const unsubRefs = useRef<Array<() => void>>([]);

  const fetchData = useCallback(async () => {
    try {
      const userEmail = (user as any)?.email;
      const userId = (user as any)?.id ? String((user as any)?.id) : undefined;
      const role = isProvider ? "prestataire" : "client";
      const data = await trackingApi.getById(intId, userEmail, userId, role);
      setTracking(data);
      setLiveEta(data.etaMinutes);
      setLiveDistance(data.distanceRemainingKm);
      const [notifs, prefData] = await Promise.all([
        notificationsApi.getForUser(data.clientId).catch(() => []),
        notificationsApi.getPreferences(data.clientId).catch(() => null),
      ]);
      setRecentNotifs(notifs as BackendNotification[]);
      setPrefs(prefData as NotificationPreference | null);
      setError(null);
    } catch (err) {
      console.error("Failed to load tracking:", err);
      setError("Impossible de charger les données de suivi.");
    } finally {
      setLoading(false);
    }
  }, [intId, user, isProvider]);

  const fetchPhotos = useCallback(async () => {
    try {
      const userEmail = (user as any)?.email;
      const userId = (user as any)?.id ? String((user as any)?.id) : undefined;
      const role = isProvider ? "prestataire" : "client";
      const bookingId = tracking?.bookingId;
      const bookingCode = tracking?.interventionCode;
      const data = await photosApi.getAll(intId, userEmail, userId, role, bookingId, bookingCode);
      setPhotos(data);
    } catch (e) {
      console.warn("Erreur chargement photos:", e);
    }
  }, [intId, user, isProvider, tracking?.bookingId, tracking?.interventionCode]);

  // Initial load
  useEffect(() => {
    setLoading(true);
    fetchData();
    fetchPhotos();
  }, [fetchData, fetchPhotos]);

  // WebSocket subscriptions
  useEffect(() => {
    let cancelled = false;

    wsService
      .connect()
      .then(() => {
        if (cancelled) return;
        setWsConnected(true);

        const unsubTracking = wsService.onTrackingUpdate(intId, (data) => {
          setTracking(data);
          setLiveEta(data.etaMinutes);
          setLiveDistance(data.distanceRemainingKm);
        });

        const unsubLocation = wsService.onLocationUpdate(intId, (loc) => {
          setLiveEta(loc.etaMinutes);
          setLiveDistance(loc.distanceRemainingKm);
          setTracking((prev) =>
            prev
              ? {
                  ...prev,
                  providerLatitude: loc.latitude,
                  providerLongitude: loc.longitude,
                  etaMinutes: loc.etaMinutes,
                  distanceRemainingKm: loc.distanceRemainingKm,
                }
              : prev
          );
        });

        const unsubNotifs = wsService.onGlobalNotifications((notif: any) => {
          setRecentNotifs((prev) => [notif, ...prev.slice(0, 9)]);
          if (notif.type === "STATUS_CHANGE" || notif.newStatus) {
            fetchData();
          }
        });

        const unsubPhotos = wsService.onPhotosUpdate(intId, (newPhoto: any) => {
          const myEmail = (user as any)?.email?.toLowerCase();
          if (myEmail) {
            if (isProvider && newPhoto.providerEmail && newPhoto.providerEmail.toLowerCase() !== myEmail) {
              return; // Do NOT show another provider's photo!
            }
            if (!isProvider && newPhoto.clientEmail && newPhoto.clientEmail.toLowerCase() !== myEmail) {
              return;
            }
          }
          setPhotos((prev) => {
            if (prev.some((p) => p.id === newPhoto.id)) return prev;
            return [...prev, newPhoto];
          });
        });

        unsubRefs.current = [unsubTracking, unsubLocation, unsubNotifs, unsubPhotos];
      })
      .catch(() => setWsConnected(false));

    return () => {
      cancelled = true;
      unsubRefs.current.forEach((fn) => fn());
      unsubRefs.current = [];
    };
  }, [intId]);

  // Background sync loop
  useEffect(() => {
    const timer = setInterval(() => {
      const userEmail = (user as any)?.email;
      const userId = (user as any)?.id ? String((user as any)?.id) : undefined;
      const role = isProvider ? "prestataire" : "client";
      trackingApi
        .getById(intId, userEmail, userId, role)
        .then((latest) => {
          setTracking((prev) => {
            if (!prev) return latest;
            if (
              prev.status !== latest.status ||
              prev.providerLatitude !== latest.providerLatitude ||
              prev.updatedAt !== latest.updatedAt ||
              (prev.timeline?.length ?? 0) !== (latest.timeline?.length ?? 0)
            ) {
              setLiveEta(latest.etaMinutes);
              setLiveDistance(latest.distanceRemainingKm);
              return latest;
            }
            return prev;
          });
        })
        .catch(() => {});

      // Sync photos in background so client and provider are always up-to-date
      fetchPhotos();
    }, 2500);

    return () => clearInterval(timer);
  }, [intId, fetchPhotos, user, isProvider]);

  const playArrivalChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch {}
  }, []);

  // Détection du changement de statut pour alerter le client immédiatement
  useEffect(() => {
    if (tracking?.status) {
      if (
        prevStatusRef.current &&
        prevStatusRef.current !== "ARRIVE" &&
        tracking.status === "ARRIVE"
      ) {
        if (!isProvider) {
          playArrivalChime();
          setToastMessage("🔔 Le prestataire est arrivé à votre domicile !");
          setTimeout(() => setToastMessage(null), 6000);
        }
      }
      prevStatusRef.current = tracking.status;
    }
  }, [tracking?.status, isProvider, playArrivalChime]);

  const handleStatusUpdate = useCallback(
    async (newStatus: InterventionStatus) => {
      // 1. Mise à jour immédiate optimiste de l'UI pour éviter tout clignotement
      setTracking((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: newStatus,
          statusLabel: STATUS_LABELS[newStatus] || newStatus,
        };
      });
      setUpdatingStatus(true);
      try {
        const actor = isProvider ? "PRESTATAIRE" : "CLIENT";
        const userEmail = (user as any)?.email;
        const userId = (user as any)?.id ? String((user as any)?.id) : undefined;
        const bookingId = tracking?.bookingId;
        const bookingCode = tracking?.interventionCode;
        const res = await trackingApi.updateStatus(
          intId,
          newStatus,
          actor,
          "",
          userEmail,
          userId,
          bookingId,
          bookingCode
        );
        if (res && res.tracking) {
          setTracking(res.tracking);
          setLiveEta(res.tracking.etaMinutes);
          setLiveDistance(res.tracking.distanceRemainingKm);
        } else {
          const fresh = await trackingApi.getById(intId, userEmail, userId, isProvider ? "prestataire" : "client");
          setTracking(fresh);
          setLiveEta(fresh.etaMinutes);
          setLiveDistance(fresh.distanceRemainingKm);
        }
        if (newStatus === "ARRIVE") {
          playArrivalChime();
        }
      } catch (e) {
        console.error("Status update failed:", e);
      } finally {
        setUpdatingStatus(false);
      }
    },
    [intId, isProvider, playArrivalChime, user, tracking?.bookingId, tracking?.interventionCode]
  );

  const handleArrived = async () => {
    await handleStatusUpdate("ARRIVE");
    setToastMessage("📍 Statut mis à jour : 'Arrivé sur place' ! Le client a été notifié instantanément.");
    setTimeout(() => setToastMessage(null), 5000);
  };

  const handleSimulateGps = async () => {
    try {
      setSimulating(true);
      const res = (await trackingApi.simulateStep(intId)) as any;
      if (res && res.tracking) {
        setTracking(res.tracking);
        setLiveEta(res.tracking.etaMinutes);
        setLiveDistance(res.tracking.distanceRemainingKm);
      }
    } catch (e) {
      console.error("GPS simulation error:", e);
    } finally {
      setSimulating(false);
    }
  };

  const updatePreference = async (field: keyof NotificationPreference, val: boolean) => {
    if (!prefs || !tracking) return;
    try {
      const updated = await notificationsApi.updatePreferences(tracking.clientId, {
        [field]: val,
      });
      setPrefs(updated);
    } catch (e) {
      console.error("Pref update error:", e);
    }
  };

  const triggerPhotoUpload = (type: "AVANT" | "APRES") => {
    selectedPhotoTypeRef.current = type;
    setSelectedPhotoType(type);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const typeToUpload = selectedPhotoTypeRef.current || selectedPhotoType;
    const captionToUpload = photoCaption.trim();
    const localBlobUrl = URL.createObjectURL(file);
    try {
      const userEmail = (user as any)?.email;
      const userId = (user as any)?.id ? String((user as any)?.id) : undefined;
      const role = isProvider ? "prestataire" : "client";
      const bookingId = tracking?.bookingId;
      const bookingCode = tracking?.interventionCode;
      const uploaded = await photosApi.upload(
        intId,
        file,
        typeToUpload,
        captionToUpload || undefined,
        userEmail,
        userId,
        role,
        bookingId,
        bookingCode
      );
      if (uploaded) {
        setLocalPreviews((prev) => ({
          ...prev,
          [uploaded.fileName]: localBlobUrl,
          [String(uploaded.id)]: localBlobUrl,
        }));
      }
      setPhotoCaption("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await fetchPhotos();
      await fetchData();
      setToastMessage(`📸 Photo ${typeToUpload === "AVANT" ? "Avant intervention" : "Après intervention"} enregistrée avec succès !`);
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err) {
      console.error("Erreur lors de l'envoi de la photo:", err);
      alert("Erreur lors du téléversement de la photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return (
      <div className="tracking-loading-state">
        <div className="loading-spinner" />
        <p>Connexion au suivi en direct...</p>
      </div>
    );
  }

  if (error || !tracking) {
    if (isProvider) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '65vh', padding: '40px 20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 18 }}>📍</div>
          <h2 style={{ color: '#1F2937', fontSize: '1.4rem', fontWeight: 800, margin: '0 0 10px 0' }}>
            Aucune mission active
          </h2>
          <p style={{ color: '#6B7280', fontSize: '0.95rem', maxWidth: 440, lineHeight: 1.6, margin: '0 0 24px 0' }}>
            Vous n'avez aucune intervention assignée ou acceptée en cours pour le moment. Dès qu'un client vous réserve et que vous acceptez sa demande, le suivi GPS et les détails apparaîtront ici.
          </p>
          <button
            onClick={() => navigate('/provider/dashboard')}
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: '#fff', border: 'none', padding: '12px 26px',
              borderRadius: 10, fontWeight: 700, fontSize: '0.95rem',
              cursor: 'pointer', boxShadow: '0 4px 14px rgba(5,150,105,0.3)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}
          >
            📋 Voir mes demandes & planning
          </button>
        </div>
      );
    }

    return (
      <div className="tracking-error-state">
        <p className="error-msg">{error || "Intervention introuvable."}</p>
        <button className="btn-retry" onClick={fetchData}>
          Réessayer
        </button>
      </div>
    );
  }

  // ── Isolation des comptes : vérifier que l'intervention appartient au client OU prestataire connecté ──
  let activeUserSaved: any = null;
  try {
    const raw = localStorage.getItem('homecare_active_user') || localStorage.getItem('homecare_user');
    if (raw) activeUserSaved = JSON.parse(raw);
  } catch {}
  const activeUserObj = user || activeUserSaved;
  const activeEmail = (activeUserObj?.email || '').toLowerCase().trim();
  const activeId = activeUserObj?.id ? String(activeUserObj.id) : undefined;
  const activeName = (activeUserObj?.name || [activeUserObj?.firstName, activeUserObj?.lastName].filter(Boolean).join(' ') || '').toLowerCase().trim();

  if (isProvider) {
    const trackingProviderEmail = ((tracking as any).providerEmail || '').toLowerCase().trim();
    const trackingProviderId = tracking.providerId ? String(tracking.providerId) : undefined;
    const trackingProviderName = (tracking.providerName || '').toLowerCase().trim();

    // Pour un prestataire : l'intervention DOIT être assignée à CE prestataire
    const isProviderOwner = Boolean(
      (trackingProviderEmail && activeEmail && trackingProviderEmail === activeEmail) ||
      (trackingProviderId && activeId && trackingProviderId === activeId) ||
      (trackingProviderName && activeName && (trackingProviderName.includes(activeName) || activeName.includes(trackingProviderName))) ||
      (intId && String(intId) !== '1' && (tracking.interventionCode === String(intId) || tracking.bookingId === String(intId) || String(tracking.id) === String(intId)))
    );

    if (!isProviderOwner) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '65vh', padding: '40px 20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 18 }}>📍</div>
          <h2 style={{ color: '#1F2937', fontSize: '1.4rem', fontWeight: 800, margin: '0 0 10px 0' }}>
            Aucune mission active
          </h2>
          <p style={{ color: '#6B7280', fontSize: '0.95rem', maxWidth: 440, lineHeight: 1.6, margin: '0 0 24px 0' }}>
            Vous n'avez aucune intervention assignée ou acceptée en cours pour le moment. Dès qu'un client vous réserve et que vous acceptez sa demande, le suivi GPS et les détails apparaîtront ici.
          </p>
          <button
            onClick={() => navigate('/provider/dashboard')}
            style={{
              background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
              color: '#fff', border: 'none', padding: '12px 26px',
              borderRadius: 10, fontWeight: 700, fontSize: '0.95rem',
              cursor: 'pointer', boxShadow: '0 4px 14px rgba(5,150,105,0.3)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}
          >
            📋 Voir mes demandes & planning
          </button>
        </div>
      );
    }
  } else {
    // Cas Client
    const isClientOwner = !activeEmail || !tracking.clientEmail ||
      tracking.clientEmail.toLowerCase() === activeEmail ||
      (activeId && String(tracking.clientId) === activeId) ||
      (activeName && tracking.clientName && (tracking.clientName.toLowerCase().includes(activeName) || activeName.includes(tracking.clientName.toLowerCase()))) ||
      (intId && String(intId) !== '1' && (tracking.interventionCode === String(intId) || tracking.bookingId === String(intId) || String(tracking.id) === String(intId)));

    if (!isClientOwner) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          minHeight: '60vh', padding: '40px 20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 18 }}>📍</div>
          <h2 style={{ color: '#1F2937', fontSize: '1.4rem', fontWeight: 800, margin: '0 0 10px 0' }}>
            Aucune réservation active
          </h2>
          <p style={{ color: '#6B7280', fontSize: '0.95rem', maxWidth: 440, lineHeight: 1.6, margin: '0 0 24px 0' }}>
            Vous n'avez pas encore fait de demande d'intervention pour ce compte. Lorsque vous réserverez un prestataire, vous pourrez suivre son trajet et l'intervention en direct ici.
          </p>
          <button
            onClick={() => navigate('/booking/new')}
            style={{
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              color: '#fff', border: 'none', padding: '12px 26px',
              borderRadius: 10, fontWeight: 700, fontSize: '0.95rem',
              cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.3)',
              display: 'inline-flex', alignItems: 'center', gap: 8,
            }}
          >
            ➕ Faire une nouvelle demande
          </button>
        </div>
      );
    }
  }

  const currentStepIndex = STEPS.indexOf(tracking.status);
  const statusColor = STATUS_COLORS[tracking.status] || "#2563EB";
  const etaVal = liveEta !== null ? liveEta : tracking.etaMinutes;
  const etaDisplay = etaVal !== null && etaVal > 0 ? `${etaVal} min` : "Arrivé";
  const distVal = liveDistance !== null ? liveDistance : tracking.distanceRemainingKm;
  const distDisplay = distVal !== null ? `${distVal.toFixed(1)} km` : "--";

  // Domaine réel du prestataire (depuis la base de données ou le profil du compte)
  const providerDomainRaw = isProvider
    ? (tracking.specialty || (user as any)?.specialty || tracking.serviceCategory || (user as any)?.businessName || "Plomberie")
    : (tracking.specialty || tracking.serviceCategory || "Nettoyage");

  const displayDomain =
    providerDomainRaw.charAt(0).toUpperCase() + providerDomainRaw.slice(1);

  // Nom exact du client et de l'adresse de l'intervention
  const displayClientName = tracking.clientName || "Eya Client";
  const displayClientPhone = tracking.clientPhone || "+216 29 745 698";
  const displayAddress = tracking.address || "14 rue de stade la marsa, Tunis";

  const displayServiceTitle = `Prestation de ${displayDomain} à domicile`;

  const timelineEvents = tracking.timeline
    ? tracking.timeline.map((item) => ({
        time: new Date(item.timestamp).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        title: item.toStatusLabel || STATUS_LABELS[item.toStatus] || item.toStatus,
        description: item.note || `Statut modifié par ${item.changedBy}`,
        status:
          item.toStatus === tracking.status
            ? ("active" as const)
            : ("completed" as const),
      }))
    : [];

  return (
    <div className="tracking-view-container">
      {/* Toast Notification Flottante */}
      {toastMessage && (
        <div className="tracking-instant-toast">
          <div style={{ fontSize: "1.4rem" }}>🔔</div>
          <div>
            <strong style={{ color: "#065F46", fontSize: "0.92rem", display: "block" }}>Notification en direct</strong>
            <span style={{ fontSize: "0.85rem", color: "#374151" }}>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Bannière d'alerte spécifique pour le client à l'arrivée du prestataire */}
      {!isProvider && tracking.status === "ARRIVE" && (
        <div className="client-arrival-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div className="banner-icon">📍</div>
            <div>
              <div className="banner-title">Le prestataire est arrivé !</div>
              <p className="banner-text">
                <strong>{tracking.providerName}</strong> est arrivé sur place devant votre adresse. Vous pouvez l'accueillir.
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary-action" onClick={() => setShowCallModal(true)} style={{ padding: "8px 14px", fontSize: "0.85rem" }}>
              📞 Appeler
            </button>
            <button className="btn-secondary-action" onClick={() => navigate(`/chat/${intId}`)} style={{ padding: "8px 14px", fontSize: "0.85rem" }}>
              💬 Message
            </button>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="tracking-hero-header" style={{ borderLeftColor: statusColor }}>
        <div className="hero-left">
          <div className={`role-badge-tag ${isProvider ? "provider" : "client"}`}>
            {isProvider ? `🟢 Espace Prestataire — Action Terrain (${displayDomain})` : "🏠 Espace Client — Suivi de l'intervention"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div
              className="hero-status-pill"
              style={{
                background: `${statusColor}1A`,
                color: statusColor,
                border: `1.5px solid ${statusColor}55`,
              }}
            >
              {wsConnected && <span className="live-dot" />}
              {tracking.statusLabel || STATUS_LABELS[tracking.status]}
            </div>
          </div>
          <h2 className="hero-service-title">{displayServiceTitle}</h2>
          <p className="hero-address">📍 {displayAddress}</p>
          <p className="hero-booking-ref">Réf : {tracking.interventionCode || "HC-2026-7939"}</p>
        </div>

        <div className="hero-eta-block">
          <div className="eta-display">
            <span className="eta-label">ETA</span>
            <span className="eta-value" style={{ color: statusColor }}>
              {etaDisplay}
            </span>
          </div>
          <div className="eta-distance">{distDisplay} restants</div>
          {wsConnected && (
            <div className="ws-badge">
              <span className="ws-dot" /> Suivi en direct
            </div>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="tracking-main-grid">
        {/* Left Column */}
        <div>
          {isProvider ? (
            /* ===== CARTE DÉDIÉE AU PRESTATAIRE (Client à servir + Bouton Arrivé) ===== */
            <div className="provider-card" style={{ borderTop: "4px solid #10B981" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                    <span style={{ fontSize: "0.75rem", textTransform: "uppercase", fontWeight: 700, color: "#059669", letterSpacing: 0.5 }}>
                      Client assigné
                    </span>
                    <span style={{ fontSize: "0.72rem", fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#ECFDF5", color: "#065F46", border: "1px solid #A7F3D0" }}>
                      Domaine : {displayDomain}
                    </span>
                  </div>
                  <h3 style={{ margin: "4px 0 2px 0", fontSize: "1.2rem", color: "#111827" }}>
                    {displayClientName}
                  </h3>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280" }}>
                    📍 {displayAddress}
                  </p>
                </div>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: "50%",
                    background: "#ECFDF5",
                    color: "#059669",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 700,
                    fontSize: "1.1rem",
                    border: "2px solid #A7F3D0",
                  }}
                >
                  {displayClientName.charAt(0)}
                </div>
              </div>

              <div style={{ background: "#F9FAFB", borderRadius: 8, padding: "10px 12px", marginBottom: 14, fontSize: "0.85rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#6B7280" }}>Téléphone client :</span>
                  <strong style={{ color: "#111827" }}>{displayClientPhone}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#6B7280" }}>Description :</span>
                  <span style={{ color: "#374151", fontStyle: "italic" }}>
                    {tracking.description || tracking.notes || "Aucune description fournie"}
                  </span>
                </div>
              </div>

              <div className="provider-actions-grid">
                <button className="btn-primary-action" onClick={() => setShowCallModal(true)}>
                  📞 Appeler le client
                </button>
                <button className="btn-secondary-action" onClick={() => navigate(`/chat/${intId}`)}>
                  💬 Chat client
                </button>
              </div>

              {/* BOUTON ÉVÉNEMENT MAJEUR : "Je suis arrivé" */}
              <div style={{ marginTop: 16 }}>
                {tracking.status === "CONFIRMEE" || tracking.status === "EN_ROUTE" ? (
                  <div>
                    <button
                      type="button"
                      className="btn-i-have-arrived pulse-anim"
                      onClick={handleArrived}
                      disabled={updatingStatus}
                    >
                      📍 Je suis arrivé sur place
                    </button>
                    <p style={{ margin: "8px 0 0 0", fontSize: "0.78rem", color: "#6B7280", textAlign: "center" }}>
                      Cliquez dès votre arrivée : le client sera immédiatement alerté par notification.
                    </p>
                  </div>
                ) : tracking.status === "ARRIVE" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div
                      style={{
                        background: "#ECFDF5",
                        border: "2px solid #10B981",
                        borderRadius: 10,
                        padding: "12px 14px",
                        textAlign: "center",
                        color: "#065F46",
                        fontWeight: 700,
                        fontSize: "0.95rem",
                      }}
                    >
                      ✅ Vous êtes arrivé sur place ! (Client notifié)
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate("EN_COURS")}
                      disabled={updatingStatus}
                      style={{
                        background: "#0EA5E9",
                        color: "#fff",
                        border: "none",
                        borderRadius: 10,
                        padding: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "0.95rem",
                      }}
                    >
                      🔧 Démarrer l'intervention (En cours)
                    </button>
                  </div>
                ) : tracking.status === "EN_COURS" ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div
                      style={{
                        background: "#EFF6FF",
                        border: "2px solid #3B82F6",
                        borderRadius: 10,
                        padding: "10px 12px",
                        textAlign: "center",
                        color: "#1E40AF",
                        fontWeight: 700,
                        fontSize: "0.9rem",
                      }}
                    >
                      ⚙️ Intervention en cours de réalisation
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate("TERMINEE")}
                      disabled={updatingStatus}
                      style={{
                        background: "#10B981",
                        color: "#fff",
                        border: "none",
                        borderRadius: 10,
                        padding: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                        fontSize: "0.95rem",
                      }}
                    >
                      🏁 Terminer la mission
                    </button>
                  </div>
                ) : (
                  <div
                    style={{
                      background: "#ECFDF5",
                      border: "1px solid #10B981",
                      borderRadius: 10,
                      padding: "12px",
                      textAlign: "center",
                      color: "#065F46",
                      fontWeight: 700,
                    }}
                  >
                    🎉 Mission terminée avec succès
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ===== CARTE DÉDIÉE AU CLIENT (Prestataire assigné - Suivi uniquement) ===== */
            <div className="provider-card">
              <div className="provider-avatar-section">
                <img
                  src="https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80"
                  alt={tracking.providerName}
                  className="provider-avatar"
                />
                <div
                  className="provider-online-dot"
                  style={{ background: wsConnected ? "#22C55E" : "#9CA3AF" }}
                />
              </div>

              <div className="provider-details">
                <h3>{tracking.providerName || "Salma sousou"}</h3>
                <p className="provider-specialty">{displayDomain}</p>
                <div className="provider-rating">
                  <span>⭐</span>
                  <span>4.9</span>
                  <span className="reviews-count">(127 avis)</span>
                </div>
              </div>

              <div className="provider-actions-grid">
                <button className="btn-primary-action" onClick={() => setShowCallModal(true)}>
                  📞 Appeler
                </button>
                <button className="btn-secondary-action" onClick={() => navigate(`/chat/${intId}`)}>
                  💬 Message
                </button>
              </div>

              {tracking.status === "TERMINEE" ? (
                <div
                  style={{
                    marginTop: 16,
                    padding: 14,
                    background: "#ECFDF5",
                    border: "2px solid #10B981",
                    borderRadius: 10,
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontWeight: 700, color: "#065F46", marginBottom: 6, fontSize: "1rem" }}>
                    🎉 Mission terminée !
                  </div>
                  <p style={{ margin: "0 0 12px 0", fontSize: "0.85rem", color: "#047857" }}>
                    Procédez au paiement pour débloquer les fonds sous séquestre et évaluez l'artisan.
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <button
                      onClick={() => navigate(`/payment/${tracking?.interventionCode || intId}`)}
                      style={{
                        background: "#10B981",
                        color: "#fff",
                        border: "none",
                        padding: "10px 14px",
                        borderRadius: 8,
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "0.9rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      💳 Débloquer le paiement
                    </button>
                    <button
                      onClick={() => navigate(`/review/${tracking?.interventionCode || tracking?.bookingId || 'HC-2026-8942'}`)}
                      style={{
                        background: "#F59E0B",
                        color: "#fff",
                        border: "none",
                        padding: "9px 14px",
                        borderRadius: 8,
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "0.88rem",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      ⭐ Laisser un avis
                    </button>
                  </div>
                </div>
              ) : (
                <button className="btn-cancel-action" onClick={() => setShowCancelModal(true)}>
                  Annuler la réservation
                </button>
              )}
            </div>
          )}

          {/* Step Progress Bar (Suivi visuel de l'avancement) */}
          <div className="steps-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h4 style={{ margin: 0, color: "#374151", fontWeight: 700 }}>
                Progression de l'intervention
              </h4>
              <span style={{ fontSize: "0.78rem", color: "#10B981", fontWeight: 600 }}>
                ● En temps réel
              </span>
            </div>
            <div className="steps-grid">
              {STEPS.map((step, i) => (
                <div
                  key={step}
                  className={`step-item ${i < currentStepIndex ? "completed" : ""} ${
                    i === currentStepIndex ? "active" : ""
                  }`}
                >
                  <div
                    className="step-dot"
                    style={{
                      background: i <= currentStepIndex ? statusColor : undefined,
                      borderColor: i <= currentStepIndex ? statusColor : undefined,
                    }}
                  >
                    {i < currentStepIndex ? "✓" : i + 1}
                  </div>
                  <div className="step-label">{STATUS_LABELS[step]}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Contrôles de simulation (Disponibles UNIQUEMENT pour le Prestataire) */}
          {isProvider && (
            <div className="sim-controls-bar">
              <span style={{ fontSize: "0.88rem", fontWeight: 600, color: "#374151" }}>
                ⚡ Contrôles du prestataire (Changement d'état & GPS) :
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                {STEPS.map((st, i) => (
                  <button
                    key={st}
                    className="sim-btn"
                    style={{
                      backgroundColor: tracking.status === st ? statusColor : undefined,
                      color: tracking.status === st ? "#fff" : undefined,
                      borderColor: i === 4 ? "#059669" : undefined,
                    }}
                    onClick={() => handleStatusUpdate(st)}
                    disabled={updatingStatus}
                  >
                    Étape {i + 1} : {STATUS_LABELS[st]}
                  </button>
                ))}
              </div>
              <button
                className="sim-btn"
                style={{ marginTop: 8, background: "#10B981", color: "white", fontWeight: 700 }}
                onClick={handleSimulateGps}
                disabled={simulating}
              >
                {simulating ? "⏳ Déplacement..." : "🚗 Avancer GPS Prestataire"}
              </button>
            </div>
          )}

          {/* Notification Preferences */}
          {prefs && (
            <div
              style={{
                background: "#F9FAFB",
                border: "1px solid #E5E7EB",
                borderRadius: 10,
                padding: 14,
                marginTop: 14,
              }}
            >
              <h4 style={{ marginBottom: 10, fontSize: "0.85rem", color: "#374151", fontWeight: 700 }}>
                🔔 Préférences Notifications Multicanal
              </h4>
              <div style={{ display: "flex", gap: 16 }}>
                {(["pushEnabled", "emailEnabled", "smsEnabled"] as const).map((field) => (
                  <label
                    key={field}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.82rem",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(prefs[field])}
                      onChange={(e) => updatePreference(field, e.target.checked)}
                      style={{ accentColor: "#2563EB" }}
                    />
                    {field === "pushEnabled" ? "Push" : field === "emailEnabled" ? "Email" : "SMS"}
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Photos + Timeline + Notifications */}
        <div>
          {/* Photos Avant / Après Card */}
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              border: "1px solid #E5E7EB",
              padding: 16,
              marginBottom: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
                borderBottom: "1px solid #F3F4F6",
                paddingBottom: 8,
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1rem", fontWeight: 700, color: "#111827" }}>
                📸 Photos du travail ({photos.length})
              </h3>
              <div style={{ display: "flex", gap: 6 }}>
                <span
                  style={{
                    fontSize: "0.75rem",
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "#EFF6FF",
                    color: "#1D4ED8",
                    fontWeight: 600,
                  }}
                >
                  {photos.filter((p) => p.photoType === "AVANT").length} Avant
                </span>
                <span
                  style={{
                    fontSize: "0.75rem",
                    padding: "2px 8px",
                    borderRadius: 999,
                    background: "#ECFDF5",
                    color: "#065F46",
                    fontWeight: 600,
                  }}
                >
                  {photos.filter((p) => p.photoType === "APRES").length} Après
                </span>
              </div>
            </div>

            {/* Photo Thumbnails / Cards */}
            {photos.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "20px 14px",
                  background: "#F9FAFB",
                  border: "1px dashed #E5E7EB",
                  borderRadius: 10,
                  color: "#6B7280",
                  fontSize: "0.85rem",
                  marginBottom: 16,
                }}
              >
                <div style={{ fontSize: "1.4rem", marginBottom: 4 }}>📷</div>
                <strong>Aucune photo enregistrée pour le moment.</strong>
                <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#9CA3AF" }}>
                  {isProvider
                    ? "Utilisez les boutons ci-dessous pour ajouter une photo Avant ou Après intervention."
                    : "Les photos ajoutées par votre prestataire apparaîtront ici dès leur téléversement."}
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                {photos.map((photo) => {
                  const url =
                    localPreviews[photo.fileName] ||
                    localPreviews[String(photo.id)] ||
                    photo.photoUrl ||
                    photo.fileUrl ||
                    "";
                  const isAvant = photo.photoType === "AVANT";
                  return (
                    <div
                      key={photo.id}
                      onClick={() => setSelectedPreviewPhoto(photo)}
                      style={{
                        background: "#fff",
                        border: "1px solid #E5E7EB",
                        borderRadius: 10,
                        overflow: "hidden",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
                        transition: "transform 0.15s ease, box-shadow 0.15s ease",
                      }}
                      title="Cliquer pour agrandir et voir le commentaire"
                    >
                      <div style={{ position: "relative", height: 120, background: "#1F2937" }}>
                        <img
                          src={url}
                          alt={photo.caption || photo.fileName}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            top: 6,
                            left: 6,
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            letterSpacing: "0.5px",
                            color: "#fff",
                            background: isAvant ? "#2563EB" : "#10B981",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.3)",
                          }}
                        >
                          {isAvant ? "📷 AVANT" : "✅ APRÈS"}
                        </span>
                      </div>
                      <div style={{ padding: "8px 10px", flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                        <div
                          style={{
                            fontSize: "0.8rem",
                            fontWeight: 600,
                            color: "#1F2937",
                            lineHeight: "1.3",
                            wordBreak: "break-word",
                            marginBottom: 4,
                          }}
                        >
                          {photo.caption || (isAvant ? "Photo avant intervention" : "Photo après intervention")}
                        </div>
                        <div style={{ fontSize: "0.68rem", color: "#6B7280" }}>
                          {photo.uploadedAt
                            ? new Date(photo.uploadedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : "Récemment"}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Zone d'Upload : Réservée UNIQUEMENT au PRESTATAIRE */}
            {isProvider ? (
              <div
                style={{
                  background: "#F8FAFC",
                  border: "1.5px dashed #10B981",
                  borderRadius: 10,
                  padding: 14,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: "0.85rem",
                    color: "#065F46",
                    marginBottom: 10,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    📸 <strong>Espace Prestataire : Ajouter une photo justificative</strong>
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#6B7280", fontWeight: 500 }}>
                    Visible en direct par le client
                  </span>
                </div>

                {/* Champ Légende / Commentaire */}
                <div style={{ marginBottom: 10 }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    💬 Légende ou commentaire :
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: État initial de la cuisine / Nettoyage terminé avec succès..."
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: "0.82rem",
                      borderRadius: 6,
                      border: "1px solid #D1D5DB",
                      boxSizing: "border-box",
                      background: "#fff",
                    }}
                  />
                </div>

                {/* Boutons d'Action Directs : Avant et Après */}
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => triggerPhotoUpload("AVANT")}
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1.5px solid #2563EB",
                      background: "#2563EB",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      cursor: uploadingPhoto ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      boxShadow: "0 2px 4px rgba(37,99,235,0.2)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span>📷</span>
                    <span>
                      {uploadingPhoto && selectedPhotoTypeRef.current === "AVANT"
                        ? "Téléversement..."
                        : "Photo Avant intervention"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => triggerPhotoUpload("APRES")}
                    style={{
                      flex: 1,
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1.5px solid #059669",
                      background: "#059669",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      cursor: uploadingPhoto ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                      boxShadow: "0 2px 4px rgba(5,150,105,0.2)",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span>✅</span>
                    <span>
                      {uploadingPhoto && selectedPhotoTypeRef.current === "APRES"
                        ? "Téléversement..."
                        : "Photo Après intervention"}
                    </span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  style={{ display: "none" }}
                  id="photo-upload-input"
                />

                <p style={{ margin: "8px 0 0", fontSize: "0.72rem", color: "#6B7280", textAlign: "center" }}>
                  💡 Entrez une légende (optionnelle), puis cliquez sur <strong>Photo Avant</strong> ou <strong>Photo Après</strong> pour choisir et envoyer le fichier.
                </p>
              </div>
            ) : (
              <div
                style={{
                  background: "#F0FDF4",
                  border: "1px solid #BBF7D0",
                  borderRadius: 8,
                  padding: "10px 14px",
                  fontSize: "0.82rem",
                  color: "#166534",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: "1.1rem" }}>🛡️</span>
                <span>
                  Ces photos sont prises et certifiées par votre prestataire pour attester de la conformité du travail.
                </span>
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="timeline-card">
            <h3>Historique de la prestation</h3>
            <div className="timeline-list">
              {timelineEvents.length === 0 ? (
                <p style={{ color: "#9CA3AF", fontSize: "0.85rem" }}>Aucun historique disponible.</p>
              ) : (
                timelineEvents.map((ev, idx) => (
                  <div
                    key={idx}
                    className={`timeline-item ${ev.status === "completed" ? "completed" : ""} ${
                      ev.status === "active" ? "active" : ""
                    }`}
                  >
                    <div className="timeline-dot" />
                    <div className="timeline-time">{ev.time}</div>
                    <div className="timeline-content-title">{ev.title}</div>
                    <div className="timeline-content-desc">{ev.description}</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Push Notifications */}
          {recentNotifs.length > 0 && (
            <div
              style={{
                background: "#fff",
                borderRadius: 12,
                border: "1px solid #E5E7EB",
                padding: 16,
                marginTop: 16,
              }}
            >
              <h4 style={{ fontSize: "0.9rem", color: "#374151", marginBottom: 12, fontWeight: 700 }}>
                🔔 Notifications reçues
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {recentNotifs.slice(0, 5).map((notif) => (
                  <div
                    key={notif.id}
                    style={{ padding: "8px 10px", borderRadius: 8, background: "#F3F4F6", fontSize: "0.8rem" }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                      <strong style={{ color: "#111827" }}>{notif.title}</strong>
                      <span
                        style={{
                          fontSize: "0.65rem",
                          padding: "1px 6px",
                          borderRadius: 999,
                          background:
                            notif.channel === "PUSH"
                              ? "#DBEAFE"
                              : notif.channel === "EMAIL"
                              ? "#EDE9FE"
                              : "#D1FAE5",
                          color:
                            notif.channel === "PUSH"
                              ? "#1D4ED8"
                              : notif.channel === "EMAIL"
                              ? "#6D28D9"
                              : "#065F46",
                          fontWeight: 700,
                        }}
                      >
                        {notif.channel}
                      </span>
                    </div>
                    <p style={{ margin: 0, color: "#6B7280" }}>
                      {notif.content.replace(/<[^>]*>/g, "").substring(0, 90)}...
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal avec Légende et Type */}
      {selectedPreviewPhoto && (
        <div
          className="tracking-modal-backdrop"
          onClick={() => setSelectedPreviewPhoto(null)}
          style={{ zIndex: 9999 }}
        >
          <div
            className="tracking-modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: 600, width: "90%", padding: 20 }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    padding: "4px 10px",
                    borderRadius: 999,
                    fontSize: "0.75rem",
                    fontWeight: 700,
                    letterSpacing: "0.5px",
                    color: "#fff",
                    background: selectedPreviewPhoto.photoType === "AVANT" ? "#2563EB" : "#10B981",
                  }}
                >
                  {selectedPreviewPhoto.photoType === "AVANT" ? "📷 AVANT INTERVENTION" : "✅ APRÈS INTERVENTION"}
                </span>
                <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>
                  {selectedPreviewPhoto.uploadedAt
                    ? new Date(selectedPreviewPhoto.uploadedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
                    : ""}
                </span>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedPreviewPhoto(null)}>
                ✕
              </button>
            </div>

            <img
              src={
                localPreviews[selectedPreviewPhoto.fileName] ||
                localPreviews[String(selectedPreviewPhoto.id)] ||
                selectedPreviewPhoto.photoUrl ||
                selectedPreviewPhoto.fileUrl ||
                ""
              }
              alt={selectedPreviewPhoto.caption || "Aperçu photo"}
              style={{ width: "100%", maxHeight: "60vh", borderRadius: 8, objectFit: "contain", background: "#111827", display: "block" }}
            />

            {/* Commentaire / Légende bien visible */}
            <div
              style={{
                marginTop: 14,
                padding: "12px 14px",
                background: "#F3F4F6",
                borderRadius: 8,
                borderLeft: `4px solid ${selectedPreviewPhoto.photoType === "AVANT" ? "#2563EB" : "#10B981"}`,
                textAlign: "left",
              }}
            >
              <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "#4B5563", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                💬 Légende & Commentaire
              </div>
              <div style={{ fontSize: "0.95rem", color: "#111827", fontWeight: 500, marginTop: 4, lineHeight: "1.4" }}>
                {selectedPreviewPhoto.caption || (selectedPreviewPhoto.photoType === "AVANT" ? "Photo avant intervention" : "Photo après intervention")}
              </div>
            </div>

            <button
              className="btn-primary-action"
              style={{ width: "100%", marginTop: 14 }}
              onClick={() => setSelectedPreviewPhoto(null)}
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Call Modal */}
      {showCallModal && (
        <div className="tracking-modal-backdrop" onClick={() => setShowCallModal(false)}>
          <div className="tracking-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Appel téléphonique</h3>
              <button className="modal-close-btn" onClick={() => setShowCallModal(false)}>
                ✕
              </button>
            </div>
            <p>Numéro masqué et sécurisé via la passerelle HomeCare :</p>
            <div
              style={{
                fontSize: "1.4rem",
                fontWeight: 700,
                textAlign: "center",
                margin: "20px 0",
                color: "#2563EB",
                padding: 12,
                background: "#EFF6FF",
                borderRadius: 8,
              }}
            >
              {tracking.providerPhone}
            </div>
            <button className="btn-primary-action" style={{ width: "100%" }} onClick={() => setShowCallModal(false)}>
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="tracking-modal-backdrop" onClick={() => setShowCancelModal(false)}>
          <div className="tracking-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Annulation de la réservation</h3>
              <button className="modal-close-btn" onClick={() => setShowCancelModal(false)}>
                ✕
              </button>
            </div>
            <p style={{ fontSize: "0.9rem", color: "#4B5563" }}>
              Attention : l'annulation à moins de 2 heures peut entraîner des frais selon nos conditions générales.
            </p>
            <div style={{ marginTop: 14 }}>
              <label
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  marginBottom: 6,
                }}
              >
                Motif d'annulation :
              </label>
              <select
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                style={{
                  width: "100%",
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid #D1D5DB",
                  fontSize: "0.9rem",
                }}
              >
                <option value="">Sélectionnez un motif...</option>
                <option value="emergency">Imprévu / Urgence personnelle</option>
                <option value="provider_late">Retard trop important du prestataire</option>
                <option value="solved">Problème déjà résolu par moi-même</option>
                <option value="other">Autre motif</option>
              </select>
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24 }}>
              <button className="btn-secondary-action" onClick={() => setShowCancelModal(false)}>
                Conserver la réservation
              </button>
              <button
                className="btn-cancel-action"
                style={{ width: "auto" }}
                onClick={async () => {
                  await handleStatusUpdate("ANNULEE");
                  setShowCancelModal(false);
                  navigate("/bookings");
                }}
              >
                Confirmer l'annulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrackingView;
