import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { NotificationItem } from '../../types';
import './NotificationCenter.css';

interface ExtendedNotification extends NotificationItem {
  dateGroup: 'today' | 'yesterday' | 'this_week';
}

export const NotificationCenter: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'bookings' | 'payments' | 'reviews' | 'system'>('all');

  const [notifications, setNotifications] = useState<ExtendedNotification[]>([
    {
      id: 'notif-1',
      title: 'Prestataire en route !',
      message: 'Marc Dupont est en route vers votre domicile. Arrivée estimée dans 12 minutes.',
      timestamp: 'Il y a 10 min',
      category: 'bookings',
      isRead: false,
      dateGroup: 'today',
      link: '/tracking',
    },
    {
      id: 'notif-2',
      title: 'Paiement sous séquestre validé',
      message: 'Votre paiement de 93,50 € a été sécurisé sur le compte séquestre pour la réservation #HC-2026-8942.',
      timestamp: 'Il y a 45 min',
      category: 'payments',
      isRead: false,
      dateGroup: 'today',
      link: '/payment',
    },
    {
      id: 'notif-3',
      title: 'Nouveau message reçu',
      message: 'Marc Dupont : "J’ai le joint et le siphon adapté dans ma camionnette."',
      timestamp: 'Il y a 1 heure',
      category: 'bookings',
      isRead: true,
      dateGroup: 'today',
      link: '/chat',
    },
    {
      id: 'notif-4',
      title: 'Laissez un avis sur Sophie Laurent',
      message: 'Votre prestation de ménage du 14 octobre est terminée. Partagez votre expérience et attribuez une note.',
      timestamp: 'Hier à 18:20',
      category: 'reviews',
      isRead: true,
      dateGroup: 'yesterday',
      link: '/reviews',
    },
    {
      id: 'notif-5',
      title: 'Paiement débloqué au prestataire',
      message: 'La prestation de ménage a été validée. Le montant de 60,00 € a été versé à Sophie Laurent.',
      timestamp: 'Hier à 17:00',
      category: 'payments',
      isRead: true,
      dateGroup: 'yesterday',
    },
    {
      id: 'notif-6',
      title: 'Mise à jour des Conditions Générales',
      message: 'Nos garanties de protection et d’assurance décennale ont été renforcées pour vos travaux à domicile.',
      timestamp: 'Il y a 3 jours',
      category: 'system',
      isRead: true,
      dateGroup: 'this_week',
    },
    {
      id: 'notif-7',
      title: 'Réservation acceptée',
      message: 'Julien Lefebvre a accepté votre demande de jardinage pour samedi 18 octobre à 10h00.',
      timestamp: 'Il y a 4 jours',
      category: 'bookings',
      isRead: true,
      dateGroup: 'this_week',
    },
  ]);

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const toggleReadStatus = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: !n.isRead } : n))
    );
  };

  const deleteNotification = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Filter based on active tab
  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === 'all') return true;
    return (
      n.category === activeTab ||
      n.type === activeTab ||
      (activeTab === 'bookings' && (n.category === 'bookings' || n.type === 'booking')) ||
      (activeTab === 'payments' && (n.category === 'payments' || n.type === 'payment')) ||
      (activeTab === 'reviews' && (n.category === 'reviews' || n.type === 'review')) ||
      (activeTab === 'system' && (n.category === 'system' || n.type === 'system'))
    );
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'bookings':
      case 'booking':
        return '📅';
      case 'payments':
      case 'payment':
        return '💳';
      case 'reviews':
      case 'review':
        return '⭐';
      case 'system':
      default:
        return '🔔';
    }
  };

  const groups: { key: 'today' | 'yesterday' | 'this_week'; label: string }[] = [
    { key: 'today', label: "Aujourd'hui" },
    { key: 'yesterday', label: 'Hier' },
    { key: 'this_week', label: 'Cette semaine' },
  ];

  return (
    <div className="notifications-container">
      {/* Header */}
      <div className="notifications-header">
        <div className="notifications-title-area">
          <h1>
            Centre de Notifications
            {unreadCount > 0 && (
              <span className="unread-badge-total">{unreadCount} non lues</span>
            )}
          </h1>
          <p style={{ margin: 0, color: '#6B7280', fontSize: '0.92rem' }}>
            Restez informé de l’avancement de vos réservations et de votre compte
          </p>
        </div>

        {unreadCount > 0 && (
          <button className="mark-all-read-btn" onClick={markAllAsRead}>
            ✓ Tout marquer comme lu
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="notifications-tabs">
        <button
          className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
          onClick={() => setActiveTab('all')}
        >
          Toutes
          <span className="tab-count-badge">{notifications.length}</span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          Réservations
          <span className="tab-count-badge">
            {notifications.filter((n) => n.category === 'bookings' || n.type === 'booking').length}
          </span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          Paiements
          <span className="tab-count-badge">
            {notifications.filter((n) => n.category === 'payments' || n.type === 'payment').length}
          </span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          Avis
          <span className="tab-count-badge">
            {notifications.filter((n) => n.category === 'reviews' || n.type === 'review').length}
          </span>
        </button>
        <button
          className={`tab-btn ${activeTab === 'system' ? 'active' : ''}`}
          onClick={() => setActiveTab('system')}
        >
          Système
          <span className="tab-count-badge">
            {notifications.filter((n) => n.category === 'system' || n.type === 'system').length}
          </span>
        </button>
      </div>

      {/* Notifications List Grouped */}
      {filteredNotifications.length === 0 ? (
        <div className="notifications-empty-state">
          <div className="empty-state-icon">📭</div>
          <h3>Aucune notification trouvée</h3>
          <p>Vous n'avez pas de notification dans cette catégorie pour le moment.</p>
        </div>
      ) : (
        groups.map((group) => {
          const groupItems = filteredNotifications.filter((n) => n.dateGroup === group.key);
          if (groupItems.length === 0) return null;

          return (
            <div key={group.key} className="notification-group">
              <div className="group-title">{group.label}</div>
              <div className="notifications-list">
                {groupItems.map((item) => (
                  <div
                    key={item.id}
                    className={`notification-card ${!item.isRead ? 'unread' : ''}`}
                    onClick={() => toggleReadStatus(item.id)}
                  >
                    <div className={`notification-icon-wrapper ${item.category}`}>
                      {getCategoryIcon(item.category || item.type || 'system')}
                    </div>

                    <div className="notification-content">
                      <div className="notification-title-row">
                        <span className="notification-title">
                          {item.title}
                          {!item.isRead && <span className="unread-indicator-dot" />}
                        </span>
                        <span className="notification-time">{item.timestamp}</span>
                      </div>
                      <div className="notification-message">{item.message}</div>

                      <div className="notification-actions">
                        {item.link && (
                          <span
                            className="notif-action-link"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(item.link || '/');
                            }}
                          >
                            Consulter les détails →
                          </span>
                        )}
                        <span style={{ flex: 1 }}></span>
                        <button
                          className="delete-notif-btn"
                          title="Supprimer la notification"
                          onClick={(e) => deleteNotification(item.id, e)}
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};

export default NotificationCenter;
