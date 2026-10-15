// ===== USER & AUTH =====
export type UserRole = 'client' | 'prestataire' | 'admin';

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
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  avatarUrl?: string;
  isVerified: boolean;
  address?: Address;
  notifications?: UserNotificationPreferences;
  createdAt: string;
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
  type: 'identity' | 'insurance' | 'diploma' | 'certification' | 'kbis';
  name: string;
  url: string;
  status: 'pending' | 'approved' | 'rejected';
  uploadedAt: string;
  reviewedAt?: string;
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
  specialties: string[];
  hourlyRate: number;
  rating: number;
  reviewsCount: number;
  trustScore: number;
  responseTime: string;
  completedJobs: number;
  verified: boolean;
  badges: string[];
  documents?: ProviderDocumentStatus;
  providerDocuments?: ProviderDocument[];
  workingHours?: Record<string, ProviderWorkingDay>;
  reviews?: Review[];
  distance?: string;
  location?: Location;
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
  referenceNumber: string;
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
}

// ===== PAYMENT =====
export type PaymentStatus = 'pending' | 'held' | 'released' | 'refunded';
export type PaymentMethodType = 'card' | 'paypal' | 'mobile_money';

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
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
  link?: string;
  icon?: string;
}

// ===== DISPUTE =====
export type DisputeStatus = 'open' | 'investigating' | 'resolved' | 'closed';

export interface DisputeItem {
  id: string;
  bookingId: string;
  bookingRef?: string;
  reportedBy: string;
  reporterName?: string;
  reporterRole?: UserRole;
  reason: string;
  description: string;
  status: DisputeStatus;
  resolution?: string;
  amount?: number;
  category?: string;
  photos?: string[];
  createdAt: string;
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
