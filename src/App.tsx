import React, { useState, createContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { DashboardLayout } from './components/layout/DashboardLayout';
import type { User } from './types';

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

// Mock users
const mockUsers: Record<string, User> = {
  client: {
    id: 'usr-101',
    firstName: 'Thomas',
    lastName: 'Dubois',
    name: 'Thomas Dubois',
    email: 'client@homecare.com',
    phone: '+216 50 123 456',
    role: 'client',
    isVerified: true,
    createdAt: '2025-01-15',
  },
  prestataire: {
    id: 'usr-202',
    firstName: 'Marc',
    lastName: 'Lefebvre',
    name: 'Marc Lefebvre',
    email: 'pro@homecare.com',
    phone: '+216 55 987 654',
    role: 'prestataire',
    isVerified: true,
    createdAt: '2024-06-20',
  },
  admin: {
    id: 'usr-001',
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
interface AuthContextType {
  user: User | null;
  login: (role: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
});

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const login = (role: string) => {
    const user = mockUsers[role] || mockUsers.client;
    setCurrentUser(user);
  };

  const logout = () => {
    setCurrentUser(null);
  };

  return (
    <AuthContext.Provider value={{ user: currentUser, login, logout }}>
      <BrowserRouter>
        <div className="app-root">
          <Navbar
            currentUser={currentUser}
            unreadNotificationsCount={currentUser ? 3 : 0}
            onLogout={logout}
          />

          <div className="app-main">
            <Routes>
              {/* Public Pages */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={
                currentUser ? <Navigate to="/dashboard" /> : <Login />
              } />
              <Route path="/register" element={
                currentUser ? <Navigate to="/dashboard" /> : <Register />
              } />
              <Route path="/services" element={<Landing />} />

              {/* Client Dashboard */}
              <Route
                path="/dashboard"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="client">
                    <ClientDashboard />
                  </DashboardLayout>
                }
              />

              {/* Provider Dashboard */}
              <Route
                path="/provider/dashboard"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="prestataire">
                    <ProviderDashboard />
                  </DashboardLayout>
                }
              />

              {/* Admin Pages */}
              <Route
                path="/admin"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="admin">
                    <AdminDashboard />
                  </DashboardLayout>
                }
              />
              <Route
                path="/admin/providers"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="admin">
                    <ProviderManagement />
                  </DashboardLayout>
                }
              />
              <Route
                path="/admin/disputes"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="admin">
                    <DisputeManagement />
                  </DashboardLayout>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <DashboardLayout currentUser={currentUser || undefined} userRole="admin">
                    <AdminDashboard />
                  </DashboardLayout>
                }
              />

              {/* Booking Pages */}
              <Route path="/booking/new" element={<NewBooking />} />
              <Route
                path="/booking/:id"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <BookingDetails />
                  </DashboardLayout>
                }
              />
              <Route
                path="/bookings/:id"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <BookingDetails />
                  </DashboardLayout>
                }
              />
              <Route
                path="/bookings"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <MyBookings />
                  </DashboardLayout>
                }
              />

              {/* Tracking */}
              <Route
                path="/tracking/:bookingId"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <TrackingView />
                  </DashboardLayout>
                }
              />

              {/* Profile Pages */}
              <Route
                path="/profile"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <UserProfile />
                  </DashboardLayout>
                }
              />
              <Route path="/provider/:id" element={<ProviderProfile />} />

              {/* Chat */}
              <Route
                path="/chat/:bookingId"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <ChatView />
                  </DashboardLayout>
                }
              />

              {/* Notifications */}
              <Route
                path="/notifications"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <NotificationCenter />
                  </DashboardLayout>
                }
              />

              {/* Payment */}
              <Route path="/payment/:bookingId" element={<PaymentView />} />

              {/* Reviews */}
              <Route
                path="/review/:bookingId"
                element={
                  <DashboardLayout currentUser={currentUser || undefined}>
                    <ReviewForm />
                  </DashboardLayout>
                }
              />
            </Routes>
          </div>

          <Footer />
        </div>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

export default App;
