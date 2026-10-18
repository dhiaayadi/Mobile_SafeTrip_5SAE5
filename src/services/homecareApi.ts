// ===== API & WebSocket Service - HomeCare Module 4 =====
// Connects the React frontend to Spring Boot backend (port 8084)

import { Client, type IMessage } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const API_BASE = '/api/v1';

// ── Types mirroring Spring Boot DTOs ──────────────────────────────────────────

export interface InterventionTracking {
  id: number;
  interventionCode: string;
  bookingId?: string;
  clientId: number;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  providerId: number;
  providerName: string;
  providerPhone: string;
  serviceTitle: string;
  serviceCategory: string;
  status: InterventionStatus;
  statusLabel: string;
  address: string;
  clientLatitude: number;
  clientLongitude: number;
  providerLatitude: number | null;
  providerLongitude: number | null;
  etaMinutes: number | null;
  distanceRemainingKm: number | null;
  scheduledAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
  timeline: StatusHistoryEntry[];
  photosAvantCount: number;
  photosApresCount: number;
  totalMessagesCount: number;
  notes: string | null;
  description?: string | null;
  specialty?: string | null;
}

export type InterventionStatus =
  | 'CONFIRMEE'
  | 'EN_ROUTE'
  | 'ARRIVE'
  | 'EN_COURS'
  | 'TERMINEE'
  | 'ANNULEE';

export interface StatusHistoryEntry {
  id: number;
  interventionId: number;
  fromStatus: InterventionStatus | null;
  toStatus: InterventionStatus;
  toStatusLabel: string;
  changedBy: string;
  note: string;
  timestamp: string;
}

export interface BackendChatMessage {
  id: number;
  interventionId: number;
  senderId: number;
  senderName: string;
  senderRole: 'CLIENT' | 'PRESTATAIRE' | 'SYSTEM';
  recipientId: number | null;
  content: string;
  messageType: 'TEXT' | 'PHOTO_AVANT' | 'PHOTO_APRES' | 'SYSTEM' | 'LOCATION_UPDATE';
  attachmentUrl: string | null;
  status: 'SENT' | 'DELIVERED' | 'READ';
  sentAt: string;
}

export interface BackendNotification {
  id: number;
  recipientId: number;
  recipientName: string;
  recipientContact: string;
  channel: 'PUSH' | 'EMAIL' | 'SMS';
  title: string;
  content: string;
  interventionId: number | null;
  status: 'SENT' | 'FAILED' | 'PENDING';
  sentAt: string;
}

export interface NotificationPreference {
  id: number;
  userId: number;
  userRole: string;
  email: string | null;
  phone: string | null;
  emailEnabled: boolean;
  smsEnabled: boolean;
  pushEnabled: boolean;
  updatedAt: string;
}

export interface InterventionPhoto {
  id: number;
  interventionId: number;
  photoType: 'AVANT' | 'APRES';
  fileName: string;
  fileUrl?: string;
  photoUrl?: string;
  fileSize?: number;
  mimeType?: string;
  uploadedBy?: string | number;
  caption: string | null;
  uploadedAt: string;
}

// ── REST API Functions ─────────────────────────────────────────────────────────

export const trackingApi = {
  getAllInterventions: (): Promise<InterventionTracking[]> =>
    fetch(`${API_BASE}/tracking/interventions`).then((r) => r.json()),

  getById: (
    id: number | string,
    userEmail?: string,
    userId?: string,
    role?: string
  ): Promise<InterventionTracking> => {
    const params = new URLSearchParams();
    if (userEmail) params.append('userEmail', userEmail);
    if (userId) params.append('userId', userId);
    if (role) params.append('role', role);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return fetch(`${API_BASE}/tracking/interventions/${id}${qs}`).then((r) =>
      r.json()
    );
  },

  updateStatus: (
    id: number | string,
    newStatus: InterventionStatus,
    changedBy = 'CLIENT',
    note = '',
    userEmail?: string,
    userId?: string,
    bookingId?: string,
    bookingCode?: string
  ): Promise<{ tracking: InterventionTracking }> =>
    fetch(`${API_BASE}/tracking/interventions/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newStatus,
        changedBy,
        note,
        userEmail,
        userId,
        bookingId,
        bookingCode,
      }),
    }).then((r) => r.json()),

  updateLocation: (
    id: number | string,
    latitude: number,
    longitude: number,
    speedKmH?: number
  ): Promise<{ tracking: InterventionTracking }> =>
    fetch(`${API_BASE}/tracking/interventions/${id}/location`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ latitude, longitude, speedKmH }),
    }).then((r) => r.json()),

  simulateStep: (id: number | string): Promise<Record<string, unknown>> =>
    fetch(`${API_BASE}/demo/simulate-step/${id}`, { method: 'POST' }).then((r) =>
      r.json()
    ),
};

export const chatApi = {
  getHistory: (interventionId: number | string): Promise<BackendChatMessage[]> =>
    fetch(`${API_BASE}/chat/${interventionId}/messages`).then((r) => r.json()),

  sendMessage: (
    interventionId: number | string,
    payload: {
      senderId: number | string;
      senderName: string;
      senderRole: 'CLIENT' | 'PRESTATAIRE' | 'SYSTEM';
      recipientId?: number | string;
      content: string;
      messageType?: string;
    }
  ): Promise<BackendChatMessage> =>
    fetch(`${API_BASE}/chat/${interventionId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then((r) => r.json()),
};

export const photosApi = {
  getAll: (
    interventionId: number | string,
    userEmail?: string,
    userId?: string,
    role?: string,
    bookingId?: string,
    bookingCode?: string
  ): Promise<InterventionPhoto[]> => {
    const params = new URLSearchParams();
    if (userEmail) params.append('userEmail', userEmail);
    if (userId) params.append('userId', userId);
    if (role) params.append('role', role);
    if (bookingId) params.append('bookingId', bookingId);
    if (bookingCode) params.append('bookingCode', bookingCode);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return fetch(`${API_BASE}/photos/intervention/${interventionId}${qs}`)
      .then((r) => r.json())
      .then((data) => (Array.isArray(data) ? data : data.value || []));
  },

  upload: (
    interventionId: number | string,
    file: File,
    photoType: 'AVANT' | 'APRES',
    caption?: string,
    userEmail?: string,
    userId?: string,
    role?: string,
    bookingId?: string,
    bookingCode?: string
  ): Promise<InterventionPhoto> => {
    const formData = new FormData();
    formData.append('interventionId', String(interventionId));
    formData.append('file', file);
    formData.append('photoType', photoType);
    if (caption) formData.append('caption', caption);
    if (userEmail) formData.append('userEmail', userEmail);
    if (userId) formData.append('userId', userId);
    if (role) formData.append('role', role);
    if (bookingId) formData.append('bookingId', bookingId);
    if (bookingCode) formData.append('bookingCode', bookingCode);
    return fetch(`${API_BASE}/photos/upload`, {
      method: 'POST',
      body: formData,
    }).then((r) => r.json());
  },
};

export const notificationsApi = {
  getForUser: (userId: number): Promise<BackendNotification[]> =>
    fetch(`${API_BASE}/notifications/user/${userId}`).then((r) => r.json()),

  getPreferences: (userId: number): Promise<NotificationPreference> =>
    fetch(`${API_BASE}/preferences/${userId}`).then((r) => r.json()),

  updatePreferences: (
    userId: number,
    prefs: Partial<Pick<NotificationPreference, 'emailEnabled' | 'smsEnabled' | 'pushEnabled'>>
  ): Promise<NotificationPreference> =>
    fetch(`${API_BASE}/preferences/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(prefs),
    }).then((r) => r.json()),
};

// ── WebSocket STOMP Client ─────────────────────────────────────────────────────

type StompCallback<T> = (data: T) => void;

class HomeCareWebSocketService {
  private endpoint: string;
  private client: Client | null = null;
  private connected = false;
  private subscriptions: Map<string, { unsubscribe: () => void }> = new Map();
  private onConnectCallbacks: Array<() => void> = [];

  constructor(endpoint: string = '/ws-homecare') {
    this.endpoint = endpoint;
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.connected && this.client?.active) {
        resolve();
        return;
      }

      this.client = new Client({
        webSocketFactory: () =>
          new SockJS(this.endpoint) as unknown as WebSocket,
        reconnectDelay: 4000,
        debug: () => {}, // silent in production
        onConnect: () => {
          this.connected = true;
          console.log('[HomeCare WS] Connected to STOMP broker');
          this.onConnectCallbacks.forEach((cb) => cb());
          this.onConnectCallbacks = [];
          resolve();
        },
        onDisconnect: () => {
          this.connected = false;
          console.log('[HomeCare WS] Disconnected');
        },
        onStompError: (frame) => {
          console.error('[HomeCare WS] STOMP error', frame);
          reject(new Error(frame.headers?.message || 'STOMP error'));
        },
      });

      this.client.activate();
    });
  }

  disconnect(): void {
    this.subscriptions.forEach((sub) => sub.unsubscribe());
    this.subscriptions.clear();
    this.client?.deactivate();
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected && (this.client?.active ?? false);
  }

  private subscribe<T>(destination: string, callback: StompCallback<T>): () => void {
    if (!this.client || !this.connected) {
      console.warn('[HomeCare WS] Not connected, cannot subscribe to', destination);
      return () => {};
    }

    const existing = this.subscriptions.get(destination);
    if (existing) existing.unsubscribe();

    const sub = this.client.subscribe(destination, (message: IMessage) => {
      try {
        const data: T = JSON.parse(message.body);
        callback(data);
      } catch (e) {
        console.error('[HomeCare WS] Parse error on', destination, e);
      }
    });

    this.subscriptions.set(destination, sub);
    return () => {
      sub.unsubscribe();
      this.subscriptions.delete(destination);
    };
  }

  // ── Tracking subscriptions ────────────────────────────────────────────────

  /** Receive full tracking updates (status changes, ETA recalculation) */
  onTrackingUpdate(
    interventionId: number | string,
    callback: StompCallback<InterventionTracking>
  ): () => void {
    return this.subscribe(
      `/topic/intervention/${interventionId}/tracking`,
      callback
    );
  }

  /** Receive real-time GPS position updates (< 1 second propagation) */
  onLocationUpdate(
    interventionId: number | string,
    callback: StompCallback<{
      latitude: number;
      longitude: number;
      etaMinutes: number;
      distanceRemainingKm: number;
    }>
  ): () => void {
    return this.subscribe(`/topic/intervention/${interventionId}/location`, callback);
  }

  /** Receive newly uploaded photos in real time */
  onPhotosUpdate(
    interventionId: number | string,
    callback: StompCallback<InterventionPhoto>
  ): () => void {
    return this.subscribe(`/topic/photos/${interventionId}`, callback);
  }

  // ── Chat subscriptions ────────────────────────────────────────────────────

  /** Receive instant chat messages in real time */
  onChatMessage(
    interventionId: number | string,
    callback: StompCallback<BackendChatMessage>
  ): () => void {
    return this.subscribe(`/topic/chat/${interventionId}`, callback);
  }

  /** Send a chat message via STOMP (< 1 second delivery) */
  sendChatMessage(
    interventionId: number,
    payload: {
      senderId: number;
      senderName: string;
      senderRole: 'CLIENT' | 'PRESTATAIRE' | 'SYSTEM';
      recipientId?: number;
      content: string;
      messageType?: string;
    }
  ): void {
    if (!this.client || !this.connected) {
      console.warn('[HomeCare WS] Not connected, cannot send message');
      return;
    }
    this.client.publish({
      destination: `/app/chat/${interventionId}/send`,
      body: JSON.stringify(payload),
    });
  }

  // ── Notification subscriptions ────────────────────────────────────────────

  /** Receive push notifications for a specific user */
  onPushNotification(
    userId: number,
    callback: StompCallback<BackendNotification>
  ): () => void {
    return this.subscribe(`/topic/notifications/${userId}`, callback);
  }

  /** Receive all system-wide notifications */
  onGlobalNotifications(callback: StompCallback<BackendNotification>): () => void {
    return this.subscribe('/topic/notifications', callback);
  }
}

// Singleton instance
export const wsService = new HomeCareWebSocketService('/ws');
export const wsChatService = new HomeCareWebSocketService('/ws');


