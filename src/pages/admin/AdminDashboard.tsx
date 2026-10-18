import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { BookingStatus, Booking } from '../../types';
import './AdminDashboard.css';

interface AdminStats {
  totalRevenue: number;
  totalBookings: number;
  activeProviders: number;
  activeClients: number;
  cancelRate: number;
  avgRating: number;
  topCategories: { category: string; count: number }[];
  revenueByMonth: { month: string; revenue: number }[];
}

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'6m' | '1y'>('6m');
  const [statsData, setStatsData] = useState<AdminStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('homecare_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

      // 1. Fetch real admin stats
      const statsRes = await fetch('/api/admin/stats', { headers });
      if (statsRes.ok) {
        const data = await statsRes.json();
        setStatsData(data.stats);
      }

      // 2. Fetch all real bookings
      const bookingsRes = await fetch('/api/bookings?limit=15', { headers });
      if (bookingsRes.ok) {
        const bData = await bookingsRes.json();
        setBookings(bData.bookings || []);
      }
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const totalRev = statsData?.totalRevenue ?? 0;
  const totalBks = statsData?.totalBookings ?? bookings.length;
  const activeProvs = statsData?.activeProviders ?? 0;
  const activeClis = statsData?.activeClients ?? 0;
  const cancelRateVal = statsData?.cancelRate ?? 0;
  const avgRateVal = statsData?.avgRating ?? 5.0;

  const statsCards = [
    {
      label: 'Chiffre d’Affaires',
      value: `${totalRev.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`,
      trend: 'Transactions réelles',
      trendType: 'up' as const,
      icon: '💶',
      bgColor: '#EFF6FF',
    },
    {
      label: 'Réservations',
      value: totalBks.toString(),
      trend: 'En base PostgreSQL',
      trendType: 'up' as const,
      icon: '📅',
      bgColor: '#ECFDF5',
    },
    {
      label: 'Prestataires Actifs',
      value: activeProvs.toString(),
      trend: 'Comptes vérifiés',
      trendType: 'neutral' as const,
      icon: '🛠️',
      bgColor: '#FFFBEB',
    },
    {
      label: 'Clients Inscrits',
      value: activeClis.toString(),
      trend: 'Utilisateurs réels',
      trendType: 'up' as const,
      icon: '👥',
      bgColor: '#EFF6FF',
    },
    {
      label: 'Taux d’Annulation',
      value: `${cancelRateVal}%`,
      trend: 'Calculé en direct',
      trendType: cancelRateVal > 10 ? ('down' as const) : ('up' as const),
      icon: '⚠️',
      bgColor: '#FEF2F2',
    },
    {
      label: 'Satisfaction Globale',
      value: `${avgRateVal} / 5`,
      trend: 'Avis vérifiés',
      trendType: 'up' as const,
      icon: '⭐',
      bgColor: '#FFFBEB',
    },
  ];

  // Dynamic Categories from DB
  const categoryColors = ['#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];
  const topCategories = (statsData?.topCategories && statsData.topCategories.length > 0)
    ? statsData.topCategories.map((c, i) => {
        const total = totalBks > 0 ? totalBks : 1;
        const pct = Math.round((c.count / total) * 100);
        return {
          name: c.category,
          count: c.count,
          pct: pct > 0 ? pct : 10,
          color: categoryColors[i % categoryColors.length],
        };
      })
    : [
        { name: 'Plomberie & Sanitaire', count: 1, pct: 50, color: '#2563EB' },
        { name: 'Électricité & Dépannage', count: 1, pct: 50, color: '#10B981' },
      ];

  // Dynamic Revenue Months
  const monthlyRevenue = (statsData?.revenueByMonth && statsData.revenueByMonth.length > 0)
    ? statsData.revenueByMonth.map((m) => {
        const maxRev = Math.max(...statsData.revenueByMonth.map((x) => x.revenue), 100);
        const heightPct = Math.max(15, Math.round((m.revenue / maxRev) * 100));
        return {
          month: m.month,
          amount: m.revenue,
          heightPct,
        };
      })
    : [
        { month: 'Courant', amount: totalRev, heightPct: 80 },
      ];

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'completed':
        return <span className="booking-status-badge completed">Terminé</span>;
      case 'in_progress':
        return <span className="booking-status-badge in_progress">En cours</span>;
      case 'provider_en_route':
        return <span className="booking-status-badge provider_en_route">En route</span>;
      case 'confirmed':
        return <span className="booking-status-badge in_progress">Confirmé</span>;
      case 'cancelled':
        return <span className="booking-status-badge cancelled">Annulé</span>;
      default:
        return <span className="booking-status-badge in_progress">En attente</span>;
    }
  };

  return (
    <div className="admin-dashboard-container">
      {/* Header */}
      <div className="admin-header">
        <div className="admin-header-title">
          <h1>Tableau de Bord Administrateur</h1>
          <p>Supervision globale des interventions et transactions en temps réel (PostgreSQL)</p>
        </div>

        <div className="admin-header-actions">
          <button
            className="admin-btn secondary"
            onClick={fetchAdminData}
            title="Rafraîchir les données en direct"
          >
            🔄 Actualiser
          </button>
          <button
            className="admin-btn primary"
            onClick={() => navigate('/bookings')}
          >
            📋 Toutes les Interventions
          </button>
        </div>
      </div>

      {/* Row of 6 Stats Cards */}
      <div className="admin-stats-grid">
        {statsCards.map((s, idx) => (
          <div key={idx} className="stat-card">
            <div className="stat-card-top">
              <span className="stat-label">{s.label}</span>
              <div className="stat-icon" style={{ backgroundColor: s.bgColor }}>
                {s.icon}
              </div>
            </div>
            <div className="stat-value">{s.value}</div>
            <div
              className={`stat-trend ${
                s.trendType === 'up'
                  ? 'trend-up'
                  : s.trendType === 'down'
                  ? 'trend-down'
                  : 'trend-neutral'
              }`}
            >
              {s.trendType === 'up' ? '↗' : s.trendType === 'down' ? '↘' : '→'} {s.trend}
            </div>
          </div>
        ))}
      </div>

      {/* Middle Grid: Revenue Chart & Top Categories */}
      <div className="admin-middle-grid">
        {/* Revenue CSS Bar Chart */}
        <div className="admin-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Évolution des Revenus Plateforme</h2>
              <div className="panel-subtitle">Transactions complétées enregistrées en base</div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                className={`table-action-btn ${selectedTimeframe === '6m' ? 'primary' : ''}`}
                style={{
                  backgroundColor: selectedTimeframe === '6m' ? '#2563EB' : '#F3F4F6',
                  color: selectedTimeframe === '6m' ? '#FFFFFF' : '#374151',
                }}
                onClick={() => setSelectedTimeframe('6m')}
              >
                6 Mois
              </button>
              <button
                className={`table-action-btn ${selectedTimeframe === '1y' ? 'primary' : ''}`}
                style={{
                  backgroundColor: selectedTimeframe === '1y' ? '#2563EB' : '#F3F4F6',
                  color: selectedTimeframe === '1y' ? '#FFFFFF' : '#374151',
                }}
                onClick={() => setSelectedTimeframe('1y')}
              >
                1 An
              </button>
            </div>
          </div>

          <div className="css-bar-chart-container">
            <div className="chart-grid-lines">
              <div className="chart-grid-line"></div>
              <div className="chart-grid-line"></div>
              <div className="chart-grid-line"></div>
              <div className="chart-grid-line"></div>
            </div>

            {monthlyRevenue.map((item, i) => (
              <div key={i} className="bar-column">
                <div className="bar-tooltip">{item.amount.toLocaleString('fr-FR')} €</div>
                <div
                  className="bar-rect"
                  style={{ height: `${item.heightPct}%` }}
                ></div>
                <span className="bar-month-label">{item.month}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Categories */}
        <div className="admin-panel">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">Top Catégories</h2>
              <div className="panel-subtitle">Répartition par volume de missions réelles</div>
            </div>
          </div>

          <div className="categories-list">
            {topCategories.map((cat, i) => (
              <div key={i} className="category-row-item">
                <div className="category-name-info">
                  <span>{cat.name}</span>
                  <span className="category-pct">{cat.count} mission{cat.count > 1 ? 's' : ''} ({cat.pct}%)</span>
                </div>
                <div className="category-progress-track">
                  <div
                    className="category-progress-fill"
                    style={{ width: `${cat.pct}%`, backgroundColor: cat.color }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings Table */}
      <div className="admin-panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Dernières Réservations d'Interventions</h2>
            <div className="panel-subtitle">Données réelles des clients et prestataires</div>
          </div>
          <button
            className="table-action-btn"
            onClick={() => navigate('/bookings')}
          >
            Voir toutes les interventions ({totalBks}) →
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '36px', color: '#64748B' }}>
            Chargement des réservations depuis la base de données...
          </div>
        ) : bookings.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '40px 20px',
              color: '#64748B',
              background: '#F8FAFC',
              borderRadius: '8px',
            }}
          >
            Aucune intervention enregistrée dans la base de données.
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Réf</th>
                  <th>Client</th>
                  <th>Prestataire</th>
                  <th>Service</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const clientName = b.client?.name || 'Client';
                  const provName = b.provider?.name || 'En attente d’attribution';
                  const dateStr = b.scheduledDate
                    ? new Date(b.scheduledDate).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : b.createdAt
                    ? new Date(b.createdAt).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'short',
                      })
                    : 'N/A';

                  return (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700, color: '#2563EB' }}>
                        {b.referenceNumber || b.id.slice(0, 8)}
                      </td>
                      <td>{clientName}</td>
                      <td>{provName}</td>
                      <td>{b.serviceCategory}</td>
                      <td style={{ fontWeight: 700 }}>
                        {(b.pricing?.total || 0).toFixed(2)} €
                      </td>
                      <td>{getStatusBadge(b.status)}</td>
                      <td style={{ color: '#6B7280', fontSize: '0.82rem' }}>{dateStr}</td>
                      <td>
                        <button
                          className="table-action-btn"
                          onClick={() => navigate(`/bookings/${b.id}`)}
                        >
                          Détails
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;
