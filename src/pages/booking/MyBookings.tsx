import React, { useState, useMemo, useContext, useEffect } from 'react';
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
  const [dateFilter, setDateFilter] = useState<string>('all'); // all, upcoming
  const [bookingsList, setBookingsList] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('homecare_token');
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      let res: Response;
      try {
        res = await fetch('/api/bookings', { headers });
        if (!res.ok && res.status !== 401 && res.status !== 403) {
          throw new Error('Trying fallback');
        }
      } catch {
        res = await fetch('http://localhost:5000/api/bookings', { headers });
      }

      if (res.ok) {
        const data = await res.json();
        if (data.bookings) {
          setBookingsList(data.bookings);
        }
      }
    } catch (err) {
      console.error('Erreur chargement réservations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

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

      // 2. Category filter (permissive search)
      if (categoryFilter !== 'all') {
        const itemCat = (item.serviceCategory || '').toLowerCase();
        const fCat = categoryFilter.toLowerCase();
        if (!itemCat.includes(fCat) && !fCat.includes(itemCat)) {
          return false;
        }
      }

      // 3. Date filter
      if (dateFilter === 'upcoming') {
        if (item.scheduledDate) {
          const itemDate = new Date(item.scheduledDate);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          if (itemDate < today) return false;
        }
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
        {loading ? (
          <div style={{ padding: '60px 20px', textAlign: 'center', color: '#64748B' }}>
            <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⏳</div>
            <div>Chargement de vos réservations depuis PostgreSQL...</div>
          </div>
        ) : filteredBookings.length === 0 ? (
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
                          <span className="hc-capsule-name">Client : {b.client?.name || 'Client'}</span>
                          <span className="hc-capsule-title">📞 {b.client?.phone || 'Non renseigné'} • 🏠 {b.client?.address || b.address}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="hc-bk-prov-capsule">
                        <span className="hc-capsule-avatar">{b.provider?.avatarUrl || '👨‍🔧'}</span>
                        <div className="hc-capsule-text">
                          <span className="hc-capsule-name">{b.provider?.name || 'Artisan en cours d’affectation'}</span>
                          <span className="hc-capsule-title">{b.provider?.title || 'Artisan vérifié'}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="hc-bk-card-right">
                  <div className="hc-bk-pricing-box">
                    <span className="hc-bk-price-amount">
                      {isProvider ? (((b.pricing?.total || 0) * 0.9)).toFixed(2) : (b.pricing?.total || 0).toFixed(2)} €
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
                          onClick={() => navigate(`/tracking/${b.referenceNumber || b.id}`)}
                        >
                          📍 Suivi GPS →
                        </button>
                        <button
                          type="button"
                          className="hc-btn hc-btn-secondary"
                          onClick={() => navigate(`/bookings/${b.id || b.referenceNumber}`)}
                        >
                          Détails
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="hc-btn hc-btn-primary hc-btn-details"
                          onClick={() => navigate(`/bookings/${b.id || b.referenceNumber}`)}
                        >
                          Détails & Suivi →
                        </button>

                        {b.status === 'completed' && (
                          <button
                            type="button"
                            className="hc-btn hc-btn-secondary hc-btn-review"
                            onClick={() => navigate(`/review/${b.referenceNumber || b.id}`)}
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
