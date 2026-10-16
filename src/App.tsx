import React, { useState, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import { ReviewForm } from './pages/reviews/ReviewForm';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { ProviderManagement } from './pages/admin/ProviderManagement';
import { DisputeManagement } from './pages/admin/DisputeManagement';
import { ClientDashboard } from './pages/dashboard/ClientDashboard';
import { ProviderDashboard } from './pages/dashboard/ProviderDashboard';

import './App.css';

// Mock users removed - authentication is now handled by the real backend API (PostgreSQL)

// Auth context
interface AuthContextType {
  user: User | null;
  login: (role: string, customUser?: User) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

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

  const login = (_role: string, customUser?: User) => {
    if (!customUser) return; // No mock fallback - user must come from the real API
    const user = customUser;
    setCurrentUser(user);
    try {
      localStorage.setItem('homecare_active_user', JSON.stringify(user));
    } catch {}
  };

  const logout = () => {
    try {
      localStorage.removeItem('homecare_active_user');
      localStorage.removeItem('homecare_token');
    } catch {}
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ user: currentUser, login, logout }}>
      <BrowserRouter>
        <Routes>
          {/* ── PUBLIC ROUTES (Navbar & Footer) ───────────────── */}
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

          {/* ── MODULE 2: NEW BOOKING (Strictly in Client Space) ── */}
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

          {/* ── 1. ESPACE CLIENT (Theme Bleu) ─────────────────── */}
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

          {/* ── 2. ESPACE PRESTATAIRE (Theme Vert) ─────────────── */}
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
            path="/provider/tracking/:bookingId"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/chat"
            element={<Navigate to="/provider/dashboard" replace />}
          />
          <Route
            path="/provider/chat/:bookingId"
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

          {/* ── 3. ESPACE ADMINISTRATEUR (Theme Violet) ───────── */}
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
                <AdminDashboard />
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
            element={<Navigate to="/tracking/HC-2026-8942" replace />}
          />
          <Route
            path="/tracking/:bookingId"
            element={
              <RoleAwareSpace user={currentUser}>
                <TrackingView />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/chat"
            element={<Navigate to="/chat/HC-2026-8942" replace />}
          />
          <Route
            path="/chat/:bookingId"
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
            path="/payment/:bookingId"
            element={
              <RoleAwareSpace user={currentUser}>
                <PaymentView />
              </RoleAwareSpace>
            }
          />
          <Route
            path="/reviews"
            element={<Navigate to="/review/HC-2026-8942" replace />}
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

          {/* ── FALLBACK ─────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

export default App;
