// ===== USER & AUTH =====
export type UserRole = 'client' | 'prestataire' | 'admin' | 'provider';

export interface Address {
  street: string;
  city: string;
  postalCode: string;
  country?: string;
  additionalInfo?: string;
}

export interface UserNotificationPreferences {
  push: boolean;
  email: boolean;
  sms: boolean;
}

export interface User {
  id: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  avatarUrl?: string;
  isVerified?: boolean;
  address?: Address;
  notifications?: UserNotificationPreferences;
  createdAt?: string;
  specialty?: string;
  companyName?: string;
  businessName?: string;
  hourlyRate?: number;
  completedJobs?: number;
}

// ===== PROVIDER =====
export interface ProviderDocumentStatus {
  idCardVerified: boolean;
  insuranceVerified: boolean;
  certificateVerified: boolean;
  kbisVerified?: boolean;
}

export interface ProviderDocument {
  id: string;
  type: 'identity' | 'insurance' | 'diploma' | 'certification' | 'kbis' | string;
  name?: string;
  title?: string;
  url?: string;
  status: 'pending' | 'approved' | 'rejected';
  uploadedAt?: string;
  submittedAt?: string;
  reviewedAt?: string;
  notes?: string;
}

export interface ProviderWorkingDay {
  start: string;
  end: string;
  active: boolean;
}

export interface Provider extends User {
  businessName?: string;
  title?: string;
  bio?: string;
  specialties?: string[];
  specialty?: string;
  hourlyRate: number;
  rating: number;
  reviewsCount: number;
  trustScore: number;
  responseTime?: string;
  completedJobs: number;
  verified?: boolean;
  badges: string[];
  status?: 'verified' | 'pending' | 'rejected' | 'suspended';
  avatar?: string;
  location?: Location | string | any;
  documents?: ProviderDocumentStatus | any[];
  providerDocuments?: ProviderDocument[];
  workingHours?: Record<string, ProviderWorkingDay>;
  reviews?: Review[];
  distance?: string;
}

// ===== LOCATION =====
export interface Location {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

// ===== SERVICE =====
export interface ServiceCategory {
  id: string;
  name: string;
  icon: string;
  description: string;
  priceStart: string;
}

export type UrgencyLevel = 'low' | 'normal' | 'medium' | 'high' | 'urgent' | 'emergency';

export interface TimeSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  available: boolean;
  isBooked?: boolean;
  isLocked?: boolean;
}

// ===== BOOKING =====
export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'provider_en_route'
  | 'provider_arrived'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export interface BookingTimelineStep {
  status: BookingStatus;
  title: string;
  timestamp: string;
  description: string;
  completed: boolean;
  current?: boolean;
}

export interface BookingPricing {
  basePrice: number;
  urgencyFee: number;
  platformFee: number;
  discount?: number;
  total: number;
}

export interface ServiceRequest {
  id: string;
  categoryId: string;
  categoryName: string;
  description: string;
  urgency: UrgencyLevel;
  address: string;
  photos?: string[];
  scheduledDate?: string;
  scheduledTime?: string;
  providerId?: string;
}

export interface Booking {
  id: string;
  referenceNumber?: string;
  status: BookingStatus;
  serviceCategory: string;
  serviceIcon?: string;
  description: string;
  urgency: UrgencyLevel;
  client: {
    id: string;
    name: string;
    phone: string;
    address: string;
  };
  provider: {
    id: string;
    name: string;
    title: string;
    phone: string;
    avatarUrl: string;
    rating: number;
    reviewsCount?: number;
    hourlyRate: number;
    distance?: string;
  };
  scheduledDate: string;
  scheduledTime: string;
  createdAt: string;
  pricing: BookingPricing;
  timeline: BookingTimelineStep[];
  address: string;
  notes?: string;

  // Convenience/legacy flat fields used in some components
  serviceTitle?: string;
  category?: string;
  clientId?: string;
  clientName?: string;
  clientAvatar?: string;
  clientPhone?: string;
  providerId?: string;
  providerName?: string;
  providerAvatar?: string;
  providerPhone?: string;
  providerSpecialty?: string;
  date?: string;
  time?: string;
  amount?: number;
  commission?: number;
  total?: number;
  durationHours?: number;
  etaMinutes?: number;
}

// ===== PAYMENT =====
export type PaymentStatus = 'pending' | 'held' | 'released' | 'refunded' | 'failed';
export type PaymentMethodType = 'card' | 'stripe';

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  commission: number;
  providerAmount: number;
  status: PaymentStatus;
  method: PaymentMethodType;
  createdAt: string;
}

// ===== REVIEW =====
export interface Review {
  id: string;
  bookingId?: string;
  authorName: string;
  authorAvatar?: string;
  clientId?: string;
  providerId?: string;
  rating: number;
  date: string;
  comment: string;
  photos?: string[];
  serviceCategory?: string;
  createdAt?: string;
}

// ===== CHAT =====
export interface ChatMessage {
  id: string;
  bookingId?: string;
  senderId: string;
  senderName?: string;
  senderRole: UserRole | 'system';
  content: string;
  type: 'text' | 'image' | 'system';
  imageUrl?: string;
  timestamp: string;
  isRead: boolean;
}

// ===== NOTIFICATION =====
export type NotificationChannel = 'push' | 'email' | 'sms';
export type NotificationType = 'booking' | 'payment' | 'review' | 'system' | 'chat';

export interface NotificationItem {
  id: string;
  userId?: string;
  title: string;
  message: string;
  type?: NotificationType;
  category?: NotificationType | string;
  timestamp?: string;
  isRead: boolean;
  createdAt?: string;
  link?: string;
  icon?: string;
}

// ===== DISPUTE =====
export type DisputeStatus = 'open' | 'investigating' | 'in_investigation' | 'resolved' | 'closed';

export interface DisputeItem {
  id: string;
  bookingId: string;
  bookingRef?: string;
  serviceTitle?: string;
  reportedBy: any;
  reporterName?: string;
  reporterRole?: UserRole;
  accusedParty?: {
    id: string;
    name: string;
    role: string;
    avatar?: string;
  };
  reason: string;
  description: string;
  status: DisputeStatus;
  resolution?: any;
  amount?: number;
  disputedAmount?: number;
  category?: string;
  photos?: string[];
  evidenceUrls?: string[];
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
  timeline?: {
    date: string;
    action: string;
    by: string;
  }[];
}

// ===== ADMIN STATS =====
export interface AdminStats {
  totalRevenue: number;
  totalBookings: number;
  activeProviders: number;
  activeClients: number;
  cancelRate: number;
  avgRating: number;
  topCategories: { category: string; count: number }[];
  revenueByMonth: { month: string; revenue: number }[];
}
