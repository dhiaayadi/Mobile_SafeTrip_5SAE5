import React, { useState, useMemo, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import './MyBookings.css';
import type { Booking, BookingStatus } from '../../types';

export const MyBookings: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const isProvider = user?.role === 'prestataire';
  const [activeTab, setActiveTab] = useState<'active' | 'completed' | 'cancelled'>('active');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all'); // all, upcoming, month

  const [bookingsList] = useState<Booking[]>([
    {
      id: 'bk-1',
      referenceNumber: 'HC-2024-9182',
      status: 'in_progress',
      serviceCategory: 'Plomberie',
      serviceIcon: '🔧',
      description: 'Réparation de fuite sous évier et changement du joint principal de robinet.',
      urgency: 'urgent',
      scheduledDate: '2024-10-18',
      scheduledTime: '11:00 - 13:00',
      createdAt: '17 Octobre 2024',
      address: '15 Rue de Rivoli, Paris 1er',
      client: {
        id: 'usr-1',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, Paris'
      },
      provider: {
        id: 'p1',
        name: 'Laurent Moreau',
        title: 'Plombier Chauffagiste Certifié',
        phone: '06 78 90 12 34',
        avatarUrl: '👨‍🔧',
        rating: 4.9,
        hourlyRate: 55,
        distance: 'En route'
      },
      pricing: {
        basePrice: 55,
        urgencyFee: 25,
        platformFee: 4.9,
        total: 84.9
      },
      timeline: []
    },
    {
      id: 'bk-2',
      referenceNumber: 'HC-2024-8840',
      status: 'confirmed',
      serviceCategory: 'Électricité',
      serviceIcon: '⚡',
      description: 'Diagnostic de disjoncteur différentiel qui saute et vérification du tableau électrique.',
      urgency: 'normal',
      scheduledDate: '2024-10-22',
      scheduledTime: '14:30 - 16:30',
      createdAt: '15 Octobre 2024',
      address: '15 Rue de Rivoli, Paris 1er',
      client: {
        id: 'usr-1',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, Paris'
      },
      provider: {
        id: 'p4',
        name: 'Marc Lefebvre',
        title: 'Électricien Installateur Agréé',
        phone: '06 33 22 11 00',
        avatarUrl: '🧑‍🔧',
        rating: 4.85,
        hourlyRate: 60,
        distance: 'Paris 4e'
      },
      pricing: {
        basePrice: 60,
        urgencyFee: 0,
        platformFee: 4.9,
        total: 64.9
      },
      timeline: []
    },
    {
      id: 'bk-3',
      referenceNumber: 'HC-2024-7411',
      status: 'completed',
      serviceCategory: 'Climatisation',
      serviceIcon: '❄️',
      description: 'Entretien annuel d’unité murale de climatisation avec nettoyage des filtres et vérification de fluide.',
      urgency: 'normal',
      scheduledDate: '2024-09-28',
      scheduledTime: '09:00 - 11:00',
      createdAt: '22 Septembre 2024',
      address: '15 Rue de Rivoli, Paris 1er',
      client: {
        id: 'usr-1',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, Paris'
      },
      provider: {
        id: 'p5',
        name: 'Farid Hamdi',
        title: 'Technicien Frigoriste Spécialisé',
        phone: '06 99 88 77 66',
        avatarUrl: '👨‍💼',
        rating: 4.92,
        hourlyRate: 65,
        distance: 'Paris 10e'
      },
      pricing: {
        basePrice: 65,
        urgencyFee: 0,
        platformFee: 4.9,
        total: 69.9
      },
      timeline: []
    },
    {
      id: 'bk-4',
      referenceNumber: 'HC-2024-6102',
      status: 'completed',
      serviceCategory: 'Serrurerie',
      serviceIcon: '🔑',
      description: 'Remplacement d’un cylindre de sécurité 5 points après perte de trousseau de clés.',
      urgency: 'emergency',
      scheduledDate: '2024-08-14',
      scheduledTime: '20:00 - 21:00',
      createdAt: '14 Août 2024',
      address: '15 Rue de Rivoli, Paris 1er',
      client: {
        id: 'usr-1',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, Paris'
      },
      provider: {
        id: 'p6',
        name: 'David Guichard',
        title: 'Serrurier Dépannage Rapide',
        phone: '06 12 98 45 67',
        avatarUrl: '🧔',
        rating: 4.78,
        hourlyRate: 70,
        distance: 'Paris 1er'
      },
      pricing: {
        basePrice: 70,
        urgencyFee: 50,
        platformFee: 4.9,
        total: 124.9
      },
      timeline: []
    },
    {
      id: 'bk-5',
      referenceNumber: 'HC-2024-5230',
      status: 'cancelled',
      serviceCategory: 'Peinture',
      serviceIcon: '🎨',
      description: 'Rafraîchissement peinture entrée et couloir (Annulé par le client suite à changement de dates).',
      urgency: 'low',
      scheduledDate: '2024-07-10',
      scheduledTime: '10:00 - 13:00',
      createdAt: '05 Juillet 2024',
      address: '15 Rue de Rivoli, Paris 1er',
      client: {
        id: 'usr-1',
        name: 'Alexandre Mercier',
        phone: '06 45 89 12 30',
        address: '15 Rue de Rivoli, Paris'
      },
      provider: {
        id: 'p7',
        name: 'Valérie Boucher',
        title: 'Artisane Peintre Décoratrice',
        phone: '06 44 33 22 11',
        avatarUrl: '👩‍🎨',
        rating: 4.88,
        hourlyRate: 40,
        distance: 'Paris 12e'
      },
      pricing: {
        basePrice: 80,
        urgencyFee: 0,
        platformFee: 4.9,
        total: 84.9
      },
      timeline: []
    }
  ]);

  // Filter logic
  const filteredBookings = useMemo(() => {
    return bookingsList.filter((item) => {
      // 1. Tab filter
      if (activeTab === 'active') {
        if (item.status !== 'in_progress' && item.status !== 'confirmed' && item.status !== 'pending') {
          return false;
        }
      } else if (activeTab === 'completed') {
        if (item.status !== 'completed') return false;
      } else if (activeTab === 'cancelled') {
        if (item.status !== 'cancelled') return false;
      }

      // 2. Category filter
      if (categoryFilter !== 'all' && item.serviceCategory.toLowerCase() !== categoryFilter.toLowerCase()) {
        return false;
      }

      // 3. Date filter
      if (dateFilter === 'upcoming') {
        const itemDate = new Date(item.scheduledDate);
        const today = new Date('2024-10-15');
        if (itemDate < today) return false;
      }

      return true;
    });
  }, [bookingsList, activeTab, categoryFilter, dateFilter]);

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'in_progress':
        return <span className="hc-badge hc-badge-info">⚡ En cours</span>;
      case 'confirmed':
        return <span className="hc-badge hc-badge-primary">✓ Confirmée</span>;
      case 'completed':
        return <span className="hc-badge hc-badge-success">🎉 Terminée</span>;
      case 'cancelled':
        return <span className="hc-badge hc-badge-danger">✕ Annulée</span>;
      default:
        return <span className="hc-badge hc-badge-warning">⏳ En attente</span>;
    }
  };

  const getCategoryCount = (tab: 'active' | 'completed' | 'cancelled') => {
    if (tab === 'active') {
      return bookingsList.filter((b) => b.status === 'in_progress' || b.status === 'confirmed' || b.status === 'pending').length;
    }
    return bookingsList.filter((b) => b.status === tab).length;
  };

  return (
    <div className="hc-mybk-page">
      <div className="hc-mybk-container">
        {/* Top Bar */}
        <div className="hc-mybk-header">
          <div>
            <h1 className="hc-mybk-title">
              {isProvider ? "Mon Planning & Interventions" : 'Mes Réservations'}
            </h1>
            <p className="hc-mybk-subtitle">
              {isProvider
                ? "Gérez vos missions assignées, consultez les coordonnées de vos clients et suivez vos interventions en temps réel."
                : "Retrouvez l'historique complet, les statuts en direct et les factures de vos interventions."}
            </p>
          </div>
          {isProvider ? (
            <button
              type="button"
              className="hc-btn hc-btn-primary"
              onClick={() => navigate('/provider/requests')}
            >
              <span>📋 Demandes Reçues</span>
            </button>
          ) : (
            <button
              type="button"
              className="hc-btn hc-btn-primary"
              onClick={() => navigate('/booking/new')}
            >
              <span>+ Nouvelle Demande</span>
            </button>
          )}
        </div>

        {/* Tab Controls */}
        <div className="hc-mybk-tabs-nav">
          <button
            type="button"
            className={`hc-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            <span>{isProvider ? 'Missions En cours & À venir' : 'Interventions En cours'}</span>
            <span className="hc-tab-badge">{getCategoryCount('active')}</span>
          </button>

          <button
            type="button"
            className={`hc-tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            <span>{isProvider ? 'Prestations Réalisées' : 'Historique Terminées'}</span>
            <span className="hc-tab-badge">{getCategoryCount('completed')}</span>
          </button>

          <button
            type="button"
            className={`hc-tab-btn ${activeTab === 'cancelled' ? 'active' : ''}`}
            onClick={() => setActiveTab('cancelled')}
          >
            <span>{isProvider ? 'Missions Déclinées / Annulées' : 'Annulées'}</span>
            <span className="hc-tab-badge">{getCategoryCount('cancelled')}</span>
          </button>
        </div>

        {/* Filter Controls Bar */}
        <div className="hc-filters-bar">
          <div className="hc-filter-group">
            <span className="hc-filter-label">Catégorie :</span>
            <select
              className="hc-filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">Toutes les catégories</option>
              <option value="plomberie">Plomberie</option>
              <option value="électricité">Électricité</option>
              <option value="climatisation">Climatisation</option>
              <option value="serrurerie">Serrurerie</option>
              <option value="peinture">Peinture</option>
            </select>
          </div>

          <div className="hc-filter-group">
            <span className="hc-filter-label">Période :</span>
            <select
              className="hc-filter-select"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">Toutes les dates</option>
              <option value="upcoming">À venir seulement</option>
            </select>
          </div>

          <div className="hc-filter-count">
            <strong>{filteredBookings.length}</strong> intervention(s) trouvée(s)
          </div>
        </div>

        {/* Bookings List or Empty State */}
        {filteredBookings.length === 0 ? (
          <div className="hc-empty-state-card">
            <div className="hc-empty-emoji">📭</div>
            <h2 className="hc-empty-title">
              {isProvider ? 'Aucune mission planifiée' : 'Aucune intervention dans cette catégorie'}
            </h2>
            <p className="hc-empty-desc">
              {isProvider
                ? 'Vous n’avez aucune intervention programmée dans ce filtre. Consultez les nouvelles demandes reçues pour accepter des missions.'
                : activeTab === 'active'
                ? "Vous n'avez aucune intervention en cours pour le moment. Besoin d'un dépannage ou de travaux ?"
                : "Aucune réservation trouvée avec les filtres sélectionnés."}
            </p>
            {isProvider ? (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={() => navigate('/provider/requests')}
              >
                Consulter les demandes reçues
              </button>
            ) : (
              <button
                type="button"
                className="hc-btn hc-btn-primary"
                onClick={() => navigate('/booking/new')}
              >
                Programmer une intervention
              </button>
            )}
          </div>
        ) : (
          <div className="hc-bookings-cards-stack">
            {filteredBookings.map((b) => (
              <div key={b.id} className="hc-booking-card-item">
                <div className="hc-bk-card-left">
                  <div className="hc-bk-icon-box">
                    <span>{b.serviceIcon}</span>
                  </div>

                  <div className="hc-bk-info-block">
                    <div className="hc-bk-top-row">
                      <span className="hc-bk-ref">#{b.referenceNumber}</span>
                      {getStatusBadge(b.status)}
                      <span className="hc-bk-category-chip">{b.serviceCategory}</span>
                    </div>

                    <h3 className="hc-bk-service-title">{b.description}</h3>

                    <div className="hc-bk-meta-row">
                      <span className="hc-meta-cell">
                        📅 <strong>{b.scheduledDate}</strong> ({b.scheduledTime})
                      </span>
                      <span className="hc-meta-sep">•</span>
                      <span className="hc-meta-cell">
                        📍 {b.address}
                      </span>
                    </div>

                    {/* Role-specific Capsule */}
                    {isProvider ? (
                      <div className="hc-bk-prov-capsule">
                        <span className="hc-capsule-avatar">👤</span>
                        <div className="hc-capsule-text">
                          <span className="hc-capsule-name">Client : {b.client.name}</span>
                          <span className="hc-capsule-title">📞 {b.client.phone} • 🏠 {b.client.address}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="hc-bk-prov-capsule">
                        <span className="hc-capsule-avatar">{b.provider.avatarUrl}</span>
                        <div className="hc-capsule-text">
                          <span className="hc-capsule-name">{b.provider.name}</span>
                          <span className="hc-capsule-title">{b.provider.title}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="hc-bk-card-right">
                  <div className="hc-bk-pricing-box">
                    <span className="hc-bk-price-amount">
                      {isProvider ? (b.pricing.total * 0.9).toFixed(2) : b.pricing.total.toFixed(2)} €
                    </span>
                    <span className="hc-bk-price-tag">
                      {isProvider ? 'Net Artisan (Com. 10% déduite)' : 'TTC Garanti'}
                    </span>
                  </div>

                  <div className="hc-bk-action-btns">
                    {isProvider ? (
                      <>
                        <button
                          type="button"
                          className="hc-btn hc-btn-primary hc-btn-details"
                          onClick={() => navigate('/provider/tracking')}
                        >
                          📍 Suivi GPS →
                        </button>
                        <button
                          type="button"
                          className="hc-btn hc-btn-secondary"
                          onClick={() => navigate('/provider/chat')}
                        >
                          💬 Messagerie
                        </button>
                        <button
                          type="button"
                          className="hc-btn hc-btn-secondary"
                          onClick={() => navigate(`/bookings/${b.referenceNumber}`)}
                        >
                          Détails
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="hc-btn hc-btn-primary hc-btn-details"
                          onClick={() => navigate(`/bookings/${b.referenceNumber}`)}
                        >
                          Détails & Suivi →
                        </button>

                        {b.status === 'completed' && (
                          <button
                            type="button"
                            className="hc-btn hc-btn-secondary hc-btn-review"
                            onClick={() => navigate('/review/HC-2026-8942')}
                          >
                            ⭐ Laisser un avis
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
