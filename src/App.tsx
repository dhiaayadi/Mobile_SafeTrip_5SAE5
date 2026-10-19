import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import type { User, UserRole } from './types';

// Space Layout components (3 distinct spaces)
import { ClientSpace } from './components/spaces/ClientSpace';
import { ProviderSpace } from './components/spaces/ProviderSpace';
import { AdminSpace } from './components/spaces/AdminSpace';

// Layout components
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';

// Page imports
import { Landing } from './pages/Landing';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { UserProfile } from './pages/profile/UserProfile';
import { ProviderProfile } from './pages/provider/ProviderProfile';
import { NewBooking } from './pages/booking/NewBooking';
import { BookingDetails } from './pages/booking/BookingDetails';
import { MyBookings } from './pages/booking/MyBookings';
import { TrackingView } from './pages/tracking/TrackingView';
import { ChatView } from './pages/chat/ChatView';
import { NotificationCenter } from './pages/notifications/NotificationCenter';
import { PaymentView } from './pages/payment/PaymentView';
import { PaymentSuccess } from './pages/payment/PaymentSuccess';
import { ReviewForm } from './pages/reviews/ReviewForm';
import { MyReviews } from './pages/reviews/MyReviews';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { TransactionsView } from './pages/admin/TransactionsView';
import { ProviderManagement } from './pages/admin/ProviderManagement';
import { DisputeManagement } from './pages/admin/DisputeManagement';
import { ClientDashboard } from './pages/dashboard/ClientDashboard';
import { ProviderDashboard } from './pages/dashboard/ProviderDashboard';
import { LoginRiskBanner } from './components/ai/LoginRiskBanner';

import './App.css';

// ── TrackingRedirect : affiche la dernière intervention du client OU un état vide ──
const TrackingRedirect: React.FC = () => {
  const [targetId, setTargetId] = useState<number | string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Identifier l'utilisateur connecté
  let savedUser: any = null;
  try {
    const raw = localStorage.getItem('homecare_active_user') || localStorage.getItem('homecare_user');
    if (raw) savedUser = JSON.parse(raw);
  } catch {}

  const isProvider = savedUser?.role === 'prestataire' || savedUser?.role === 'provider';

  useEffect(() => {
    let cancelled = false;
    const fetchLastId = async () => {
      try {
        const uEmail = savedUser?.email?.toLowerCase();
        const uId = savedUser?.id ? String(savedUser.id) : undefined;
        const uName = (savedUser?.name || [savedUser?.firstName, savedUser?.lastName].filter(Boolean).join(' '))?.toLowerCase();

        // 1. Si prestataire : vérifier d'abord ses réservations actives via l'API bookings
        if (isProvider) {
          const token = localStorage.getItem('homecare_token');
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          };
          const bRes = await fetch('http://localhost:5000/api/bookings', { headers }).catch(() => null);
          if (bRes && bRes.ok) {
            const bData = await bRes.json().catch(() => null);
            if (bData?.bookings && Array.isArray(bData.bookings)) {
              const active = bData.bookings.filter((b: any) =>
                ['confirmed', 'provider_en_route', 'provider_arrived', 'in_progress'].includes(b.status)
              );
              if (active.length > 0 && !cancelled) {
                setTargetId(active[0].id || active[0].referenceNumber);
                setLoading(false);
                return;
              }
            }
          }
        }

        // 2. Vérifier via trackingApi
        const all = await (await import('./services/homecareApi')).trackingApi.getAllInterventions();
        if (cancelled) return;

        if (!all || !Array.isArray(all) || all.length === 0) {
          setLoading(false);
          return;
        }

        let filtered: any[] = [];
        if (isProvider) {
          // Filtrer par prestataire
          filtered = all.filter((iv: any) => {
            const matchEmail = uEmail && iv.providerEmail?.toLowerCase() === uEmail;
            const matchId = uId && String(iv.providerId) === uId;
            const matchName = uName && iv.providerName && (iv.providerName.toLowerCase().includes(uName) || uName.includes(iv.providerName.toLowerCase()));
            return matchEmail || matchId || matchName;
          });
        } else {
          // Filtrer par client
          filtered = all.filter((iv: any) => {
            const matchEmail = uEmail && iv.clientEmail?.toLowerCase() === uEmail;
            const matchId = uId && String(iv.clientId) === uId;
            return matchEmail || matchId;
          });
        }

        // Si aucune intervention pour ce compte → targetId reste null
        if (filtered.length === 0) {
          if (!cancelled) setLoading(false);
          return;
        }

        filtered.sort((a, b) => {
          const da = new Date(a.updatedAt || a.scheduledAt || 0).getTime();
          const db = new Date(b.updatedAt || b.scheduledAt || 0).getTime();
          return db - da;
        });

        if (!cancelled && filtered[0]) {
          const tId = filtered[0].interventionCode || filtered[0].bookingId || filtered[0].id;
          setTargetId(tId);
        }
      } catch {
        // En cas d'erreur API → targetId reste null
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchLastId();
    return () => { cancelled = true; };
  }, [isProvider, savedUser?.email, savedUser?.id]);

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', flexDirection: 'column', gap: 16 }}>
      <div style={{ width: 36, height: 36, border: '3px solid #E5E7EB', borderTop: '3px solid #2563EB', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <p style={{ color: '#6B7280', fontSize: '0.9rem', margin: 0 }}>Chargement du suivi...</p>
    </div>
  );

  // Si l'utilisateur a une intervention → rediriger vers son ID
  if (targetId) return <Navigate to={`/tracking/${targetId}`} replace />;

  // État vide pour prestataire
  if (isProvider) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        minHeight: '60vh', padding: '40px 20px', textAlign: 'center',
      }}>
        <div style={{ fontSize: '4rem', marginBottom: 20 }}>📍</div>
        <h2 style={{ color: '#1F2937', fontSize: '1.5rem', fontWeight: 800, margin: '0 0 12px 0' }}>
          Aucune mission active
        </h2>
        <p style={{ color: '#6B7280', fontSize: '0.95rem', maxWidth: 460, lineHeight: 1.6, margin: '0 0 28px 0' }}>
          Vous n'avez aucune intervention assignée ou acceptée en cours pour le moment. Dès qu'un client effectue une réservation et que vous l'acceptez, le suivi GPS et les détails apparaîtront ici.
        </p>
        <button
          onClick={() => navigate('/provider/dashboard')}
          style={{
            background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
            color: '#fff', border: 'none', padding: '14px 28px',
            borderRadius: 12, fontWeight: 700, fontSize: '1rem',
            cursor: 'pointer', boxShadow: '0 4px 14px rgba(5,150,105,0.35)',
            display: 'inline-flex', alignItems: 'center', gap: 8,
          }}
        >
          📋 Voir mon tableau de bord & planning
        </button>
      </div>
    );
  }

  // État vide pour client
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      minHeight: '60vh', padding: '40px 20px', textAlign: 'center',
    }}>
      <div style={{ fontSize: '4rem', marginBottom: 20 }}>📍</div>
      <h2 style={{ color: '#1F2937', fontSize: '1.5rem', fontWeight: 800, margin: '0 0 12px 0' }}>
        Aucune réservation active
      </h2>
      <p style={{ color: '#6B7280', fontSize: '0.95rem', maxWidth: 420, lineHeight: 1.6, margin: '0 0 28px 0' }}>
        Vous n'avez pas encore fait de demande d'intervention. Faites appel à l'un de nos artisans qualifiés pour suivre votre prestation en temps réel ici.
      </p>
      <button
        onClick={() => navigate('/booking/new')}
        style={{
          background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
          color: '#fff', border: 'none', padding: '14px 28px',
          borderRadius: 12, fontWeight: 700, fontSize: '1rem',
          cursor: 'pointer', boxShadow: '0 4px 14px rgba(37,99,235,0.35)',
          display: 'inline-flex', alignItems: 'center', gap: 8,
        }}
      >
        ➕ Faire ma première demande
      </button>
    </div>
  );
};


// Default mock users for demo / fallback
const mockUsers: Record<string, User> = {
  client: {
    id: '101',
    firstName: 'Sami',
    lastName: 'Ben Amor',
    name: 'Sami Ben Amor',
    email: 'client@homecare.com',
    phone: '+216 98 123 456',
    role: 'client',
    isVerified: true,
    createdAt: '2025-01-15',
  },
  prestataire: {
    id: '201',
    firstName: 'Mohamed',
    lastName: 'Trabelsi',
    name: 'Mohamed Trabelsi',
    email: 'pro@homecare.com',
    phone: '+216 22 789 012',
    role: 'prestataire',
    isVerified: true,
    createdAt: '2024-06-20',
  },
  admin: {
    id: '1',
    firstName: 'Admin',
    lastName: 'HomeCare',
    name: 'Admin HomeCare',
    email: 'admin@homecare.com',
    phone: '+216 70 000 001',
    role: 'admin',
    isVerified: true,
    createdAt: '2024-01-01',
  },
};

// Auth context
import { AuthContext } from './context/AuthContext';
export { AuthContext };

// Public Layout helper (Navbar + Content + Footer)
const PublicLayout: React.FC<{
  currentUser: User | null;
  onLogout: () => void;
  children: React.ReactNode;
}> = ({ currentUser, onLogout, children }) => {
  return (
    <div className="app-root">
      <Navbar
        currentUser={currentUser}
        unreadNotificationsCount={currentUser ? 3 : 0}
        onLogout={onLogout}
      />
      <div className="app-main">{children}</div>
      <Footer />
    </div>
  );
};

// Role-Aware Space Component: wraps shared views into the user's specific space!
const RoleAwareSpace: React.FC<{
  user: User | null;
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}> = ({ user, allowedRoles, children }) => {
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'prestataire') return <Navigate to="/provider/dashboard" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  // Renders strictly matching the user's role!
  if (user.role === 'admin') {
    return <AdminSpace user={user}>{children}</AdminSpace>;
  }
  if (user.role === 'prestataire') {
    return <ProviderSpace user={user}>{children}</ProviderSpace>;
  }
  return <ClientSpace user={user}>{children}</ClientSpace>;
};

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('homecare_active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const login = (role: string, customUser?: User) => {
    const user = customUser || mockUsers[role] || mockUsers.client;
    setCurrentUser(user);
    try {
      localStorage.setItem('homecare_active_user', JSON.stringify(user));
    } catch {}
  };

  const logout = () => {
    try {
      localStorage.removeItem('homecare_active_user');
      localStorage.removeItem('homecare_token');
      sessionStorage.removeItem('homecare_login_risk');
    } catch {}
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ user: currentUser, login, logout }}>
      <BrowserRouter>
        <LoginRiskBanner />
        <Routes>
          {/* â”€â”€ PUBLIC ROUTES (Navbar & Footer) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <Route
            path="/"
            element={
              <PublicLayout currentUser={currentUser} onLogout={logout}>
                <Landing />
              </PublicLayout>
            }
          />
          <Route
            path="/login"
            element={
              currentUser ? (
                currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
                currentUser.role === 'prestataire' ? <Navigate to="/provider/dashboard" replace /> :
                <Navigate to="/dashboard" replace />
              ) : (
                <Login />
              )
            }
          />
          <Route
            path="/register"
            element={
              currentUser ? (
                currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
                currentUser.role === 'prestataire' ? <Navigate to="/provider/dashboard" replace /> :
                <Navigate to="/dashboard" replace />
              ) : (
                <Register />
              )
            }
          />
          <Route
            path="/services"
            element={
              <PublicLayout currentUser={currentUser} onLogout={logout}>
                <Landing />
              </PublicLayout>
            }
          />

          {/* â”€â”€ MODULE 2: NEW BOOKING (Strictly in Client Space) â”€â”€ */}
          <Route
            path="/booking/new"
            element={
              !currentUser ? (
                <Navigate to="/login" replace />
              ) : currentUser.role === 'admin' ? (
                <Navigate to="/admin" replace />
              ) : currentUser.role === 'prestataire' ? (
                <Navigate to="/provider/dashboard" replace />
              ) : (
                <ClientSpace user={currentUser}>
                  <NewBooking />
                </ClientSpace>
              )
            }
          />

          {/* â”€â”€ 1. ESPACE CLIENT (Theme Bleu) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <Route
            path="/dashboard"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
              currentUser.role === 'prestataire' ? <Navigate to="/provider/dashboard" replace /> :
              <ClientSpace user={currentUser}>
                <ClientDashboard />
              </ClientSpace>
            }
          />
          <Route
            path="/client/dashboard"
            element={<Navigate to="/dashboard" replace />}
          />

          {/* â”€â”€ 2. ESPACE PRESTATAIRE (Theme Vert) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <Route
            path="/provider/dashboard"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
              currentUser.role === 'client' ? <Navigate to="/dashboard" replace /> :
              <ProviderSpace user={currentUser}>
                <ProviderDashboard />
              </ProviderSpace>
            }
          />
          <Route
            path="/provider/requests"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/planning"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/bookings"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/tracking"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/tracking/:interventionId"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/chat"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/chat/:interventionId"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/notifications"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/earnings"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/payment"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/payment/:bookingId"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/reviews"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/profile"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'prestataire' ? <Navigate to="/dashboard" replace /> :
              <ProviderSpace user={currentUser}>
                <ProviderProfile />
              </ProviderSpace>
            }
          />
          <Route
            path="/provider/:id"
            element={
              !currentUser ? (
                <PublicLayout currentUser={null} onLogout={logout}>
                  <ProviderProfile />
                </PublicLayout>
              ) : currentUser.role === 'prestataire' ? (
                <ProviderSpace user={currentUser}>
                  <ProviderProfile />
                </ProviderSpace>
              ) : currentUser.role === 'client' ? (
                <ClientSpace user={currentUser}>
                  <ProviderProfile />
                </ClientSpace>
              ) : (
                <AdminSpace user={currentUser}>
                  <ProviderProfile />
                </AdminSpace>
              )
            }
          />

          {/* â”€â”€ 3. ESPACE ADMINISTRATEUR (Theme Violet) â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <Route
            path="/admin"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? (
                currentUser.role === 'prestataire' ? <Navigate to="/provider/dashboard" replace /> : <Navigate to="/dashboard" replace />
              ) : (
                <AdminSpace user={currentUser}>
                  <AdminDashboard />
                </AdminSpace>
              )
            }
          />
          <Route
            path="/admin/dashboard"
            element={<Navigate to="/admin" replace />}
          />
          <Route
            path="/admin/providers"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? <Navigate to="/dashboard" replace /> :
              <AdminSpace user={currentUser}>
                <ProviderManagement />
              </AdminSpace>
            }
          />
          <Route
            path="/admin/disputes"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? <Navigate to="/dashboard" replace /> :
              <AdminSpace user={currentUser}>
                <DisputeManagement />
              </AdminSpace>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? <Navigate to="/dashboard" replace /> :
              <AdminSpace user={currentUser}>
                <AdminDashboard />
              </AdminSpace>
            }
          />
          <Route
            path="/admin/payments"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? <Navigate to="/dashboard" replace /> :
              <AdminSpace user={currentUser}>
                <TransactionsView />
              </AdminSpace>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role !== 'admin' ? <Navigate to="/dashboard" replace /> :
              <AdminSpace user={currentUser}>
                <NotificationCenter />
              </AdminSpace>
            }
          />

          {/* ── SHARED ROUTES (Wrapped in the user's active space!) ── */}
          <Route
            path="/bookings"
            element={
              <RoleAwareSpace user={currentUser}>
                <MyBookings />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/bookings/:id"
            element={
              <RoleAwareSpace user={currentUser}>
                <BookingDetails />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/booking/:id"
            element={
              <RoleAwareSpace user={currentUser}>
                <BookingDetails />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/tracking"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              <RoleAwareSpace user={currentUser}>
                <TrackingRedirect />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/tracking/:interventionId"
            element={
              <RoleAwareSpace user={currentUser}>
                <TrackingView />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/chat"
            element={<Navigate to="/chat/1" replace />}
          />
          <Route
            path="/chat/:interventionId"
            element={
              <RoleAwareSpace user={currentUser}>
                <ChatView />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/notifications"
            element={
              <RoleAwareSpace user={currentUser}>
                <NotificationCenter />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/payment"
            element={<Navigate to="/payment/HC-2026-8942" replace />}
          />
          <Route
            path="/payment/success"
            element={
              <RoleAwareSpace user={currentUser}>
                <PaymentSuccess />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/payment/:bookingId"
            element={
              <RoleAwareSpace user={currentUser}>
                <PaymentView />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/reviews"
            element={
              <RoleAwareSpace user={currentUser}>
                <MyReviews />
              </RoleAwareSpace>
            }
          />

          <Route
            path="/review/:bookingId"
            element={
              <RoleAwareSpace user={currentUser}>
                <ReviewForm />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/profile"
            element={
              !currentUser ? <Navigate to="/login" replace /> :
              currentUser.role === 'prestataire' ? <Navigate to="/provider/profile" replace /> :
              currentUser.role === 'admin' ? <Navigate to="/admin" replace /> :
              <ClientSpace user={currentUser}>
                <UserProfile />
              </ClientSpace>
            }
          />

          {/* â”€â”€ FALLBACK â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

export default App;



