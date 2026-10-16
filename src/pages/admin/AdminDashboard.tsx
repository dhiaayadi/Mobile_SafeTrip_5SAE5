import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { BookingStatus } from '../../types';
import './AdminDashboard.css';

interface AdminBookingRow {
  id: string;
  client: string;
  provider: string;
  service: string;
  amount: number;
  status: BookingStatus;
  date: string;
}

export const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'6m' | '1y'>('6m');

  const stats = [
    {
      label: 'Chiffre d’Affaires',
      value: '128 450 €',
      trend: '+14.2% vs m-1',
      trendType: 'up',
      icon: '💶',
      bgColor: '#EFF6FF',
    },
    {
      label: 'Réservations',
      value: '3 842',
      trend: '+8.5% ce mois',
      trendType: 'up',
      icon: '📅',
      bgColor: '#ECFDF5',
    },
    {
      label: 'Prestataires',
      value: '428',
      trend: '18 en attente',
      trendType: 'neutral',
      icon: '🛠️',
      bgColor: '#FFFBEB',
    },
    {
      label: 'Clients Actifs',
      value: '6 120',
      trend: '+240 nouveaux',
      trendType: 'up',
      icon: '👥',
      bgColor: '#EFF6FF',
    },
    {
      label: 'Taux d’Annulation',
      value: '2.8%',
      trend: '-0.4% baisse',
      trendType: 'up',
      icon: '⚠️',
      bgColor: '#FEF2F2',
    },
    {
      label: 'Satisfaction Globale',
      value: '4.86 / 5',
      trend: '96% avis positifs',
      trendType: 'up',
      icon: '⭐',
      bgColor: '#FFFBEB',
    },
  ];

  const monthlyRevenue = [
    { month: 'Mai', amount: 16500, heightPct: 55 },
    { month: 'Juin', amount: 18200, heightPct: 62 },
    { month: 'Juil', amount: 22800, heightPct: 78 },
    { month: 'Août', amount: 20400, heightPct: 70 },
    { month: 'Sept', amount: 24900, heightPct: 86 },
    { month: 'Oct', amount: 28450, heightPct: 98 },
  ];

  const categories = [
    { name: 'Plomberie & Chauffage', count: 1240, pct: 32, color: '#2563EB' },
    { name: 'Ménage & Aide Ménagère', count: 1050, pct: 28, color: '#10B981' },
    { name: 'Électricité & Dépannage', count: 680, pct: 18, color: '#F59E0B' },
    { name: 'Jardinage & Espaces Verts', count: 520, pct: 14, color: '#8B5CF6' },
    { name: 'Peinture & Rénovation', count: 352, pct: 8, color: '#EC4899' },
  ];

  const recentBookings: AdminBookingRow[] = [
    {
      id: 'HC-2026-8942',
      client: 'Thomas Martin',
      provider: 'Marc Dupont',
      service: 'Réparation de fuite d’eau',
      amount: 93.5,
      status: 'provider_en_route',
      date: 'Aujourd’hui 14:18',
    },
    {
      id: 'HC-2026-8941',
      client: 'Émilie Roux',
      provider: 'Sophie Laurent',
      service: 'Ménage 3h à domicile',
      amount: 60.0,
      status: 'completed',
      date: 'Aujourd’hui 12:30',
    },
    {
      id: 'HC-2026-8940',
      client: 'Karim Bensaid',
      provider: 'Alexandre Mercier',
      service: 'Remplacement tableau électrique',
      amount: 220.0,
      status: 'in_progress',
      date: 'Aujourd’hui 11:00',
    },
    {
      id: 'HC-2026-8939',
      client: 'Claire Leroy',
      provider: 'Julien Lefebvre',
      service: 'Tonte de pelouse & taille haies',
      amount: 85.0,
      status: 'completed',
      date: 'Hier 16:45',
    },
    {
      id: 'HC-2026-8938',
      client: 'Antoine Morel',
      provider: 'David Simon',
      service: 'Peinture salon 25m²',
      amount: 340.0,
      status: 'cancelled',
      date: 'Hier 10:15',
    },
  ];

  const getStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'completed':
        return <span className="booking-status-badge completed">Terminé</span>;
      case 'in_progress':
        return <span className="booking-status-badge in_progress">En cours</span>;
      case 'provider_en_route':
        return <span className="booking-status-badge provider_en_route">En route</span>;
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
          <p>Supervision globale de l'activité, des transactions et de la performance opérationnelle</p>
        </div>

        <div className="admin-header-actions">
          <button
            className="admin-btn secondary"
            onClick={() => alert('Exportation du rapport comptable en CSV en cours...')}
          >
            📥 Exporter CSV
          </button>
          <button
            className="admin-btn primary"
            onClick={() => navigate('/admin')}
          >
            ⚡ Actions Rapides
          </button>
        </div>
      </div>

      {/* Row of 6 Stats Cards */}
      <div className="admin-stats-grid">
        {stats.map((s, idx) => (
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
              <div className="panel-subtitle">Volume des transactions mensuelles brutes (6 derniers mois)</div>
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
              <div className="panel-subtitle">Répartition par volume de missions</div>
            </div>
          </div>

          <div className="categories-list">
            {categories.map((cat, i) => (
              <div key={i} className="category-row-item">
                <div className="category-name-info">
                  <span>{cat.name}</span>
                  <span className="category-pct">{cat.count} missions ({cat.pct}%)</span>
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
            <h2 className="panel-title">Dernières Réservations</h2>
            <div className="panel-subtitle">Transactions récentes soumises ou en cours de traitement</div>
          </div>
          <button
            className="table-action-btn"
            onClick={() => navigate('/admin/providers')}
          >
            Voir toutes les réservations →
          </button>
        </div>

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
              {recentBookings.map((b) => (
                <tr key={b.id}>
                  <td style={{ fontWeight: 700, color: '#2563EB' }}>{b.id}</td>
                  <td>{b.client}</td>
                  <td>{b.provider}</td>
                  <td>{b.service}</td>
                  <td style={{ fontWeight: 700 }}>{b.amount.toFixed(2)} €</td>
                  <td>{getStatusBadge(b.status)}</td>
                  <td style={{ color: '#6B7280', fontSize: '0.82rem' }}>{b.date}</td>
                  <td>
                    <button
                      className="table-action-btn"
                      onClick={() => navigate('/admin/disputes')}
                    >
                      Détails
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
