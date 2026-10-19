import React, { useState } from 'react';
import type { Provider, ProviderDocument } from '../../types';
import './ProviderManagement.css';
import { ProviderRiskBadge } from '../../components/ai/ProviderRiskBadge';

export const ProviderManagement: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Mock initial providers
  const [providers, setProviders] = useState<Provider[]>([
    {
      id: 'prov-201',
      name: 'Marc Dupont',
      email: 'marc.dupont@email.fr',
      phone: '+33 6 98 76 54 32',
      avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80',
      role: 'provider',
      specialty: 'Plomberie & Chauffage',
      rating: 4.9,
      reviewsCount: 124,
      trustScore: 98,
      isVerified: true,
      status: 'verified',
      hourlyRate: 55,
      location: 'Paris (75008)',
      badges: ['Top Prestataire', 'Vérifié 100%', 'Garantie HomeCare'],
      completedJobs: 142,
      createdAt: '12 Janvier 2025',
      documents: [
        {
          id: 'doc-1',
          title: 'Pièce d’identité (CNI recto/verso)',
          type: 'id_card',
          status: 'approved',
          submittedAt: '12/01/2025',
        },
        {
          id: 'doc-2',
          title: 'Extrait Kbis (SIRET 849 203 112)',
          type: 'business_reg',
          status: 'approved',
          submittedAt: '12/01/2025',
        },
        {
          id: 'doc-3',
          title: 'Assurance Responsabilité Civile Pro (Allianz)',
          type: 'insurance',
          status: 'approved',
          submittedAt: '14/01/2025',
        },
      ],
    },
    {
      id: 'prov-202',
      name: 'Sophie Laurent',
      email: 'sophie.laurent@email.fr',
      phone: '+33 6 45 12 78 90',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
      role: 'provider',
      specialty: 'Ménage & Aide Ménagère',
      rating: 4.8,
      reviewsCount: 89,
      trustScore: 92,
      isVerified: true,
      status: 'verified',
      hourlyRate: 22,
      location: 'Boulogne-Billancourt (92100)',
      badges: ['Vérifié 100%', 'Super Pro'],
      completedJobs: 98,
      createdAt: '03 Mars 2025',
      documents: [
        {
          id: 'doc-4',
          title: 'Passeport biométrique',
          type: 'id_card',
          status: 'approved',
          submittedAt: '03/03/2025',
        },
        {
          id: 'doc-5',
          title: 'Casier judiciaire (Bulletin n°3)',
          type: 'certification',
          status: 'approved',
          submittedAt: '04/03/2025',
        },
      ],
    },
    {
      id: 'prov-203',
      name: 'Alexandre Mercier',
      email: 'alex.mercier@elec-pro.fr',
      phone: '+33 6 33 22 11 00',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      role: 'provider',
      specialty: 'Électricité générale',
      rating: 4.6,
      reviewsCount: 15,
      trustScore: 68,
      isVerified: false,
      status: 'pending',
      hourlyRate: 60,
      location: 'Montreuil (93100)',
      badges: ['Nouveau Prestataire'],
      completedJobs: 18,
      createdAt: '10 Octobre 2026',
      documents: [
        {
          id: 'doc-6',
          title: 'Carte Nationale d’Identité',
          type: 'id_card',
          status: 'approved',
          submittedAt: '10/10/2026',
        },
        {
          id: 'doc-7',
          title: 'Attestation d’Assurance Décennale Électricité',
          type: 'insurance',
          status: 'pending',
          submittedAt: '11/10/2026',
          notes: 'En attente de vérification de validité auprès de la compagnie',
        },
        {
          id: 'doc-8',
          title: 'Diplôme CAP / BP Électricien',
          type: 'certification',
          status: 'pending',
          submittedAt: '11/10/2026',
        },
      ],
    },
    {
      id: 'prov-204',
      name: 'Julien Lefebvre',
      email: 'j.lefebvre@jardins.com',
      phone: '+33 7 11 44 77 88',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
      role: 'provider',
      specialty: 'Jardinage & Espaces Verts',
      rating: 4.7,
      reviewsCount: 42,
      trustScore: 85,
      isVerified: true,
      status: 'verified',
      hourlyRate: 30,
      location: 'Versailles (78000)',
      badges: ['Expert Espaces Verts'],
      completedJobs: 56,
      createdAt: '18 Février 2025',
      documents: [
        {
          id: 'doc-9',
          title: 'Permis de conduire & CNI',
          type: 'id_card',
          status: 'approved',
          submittedAt: '18/02/2025',
        },
      ],
    },
    {
      id: 'prov-205',
      name: 'Damien Vasseur',
      email: 'd.vasseur@brico-express.fr',
      phone: '+33 6 00 99 88 77',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
      role: 'provider',
      specialty: 'Peinture & Rénovation',
      rating: 3.2,
      reviewsCount: 8,
      trustScore: 40,
      isVerified: false,
      status: 'rejected',
      hourlyRate: 40,
      location: 'Saint-Denis (93200)',
      badges: [],
      completedJobs: 9,
      createdAt: '01 Septembre 2026',
      documents: [
        {
          id: 'doc-10',
          title: 'Extrait Kbis non conforme / radié',
          type: 'business_reg',
          status: 'rejected',
          submittedAt: '01/09/2026',
          notes: 'Société fermée au registre du commerce',
        },
      ],
    },
  ]);

  // Helper de calcul du risque conforme au modèle XGBoost Module 1
  const getProviderRiskLevel = (p: Provider): 'faible' | 'moyen' | 'élevé' => {
    if (p.status === 'rejected' || (p.trustScore && p.trustScore < 60)) return 'élevé';
    if ((p.trustScore && p.trustScore < 85) || p.status === 'pending') return 'moyen';
    return 'faible';
  };

  // Filtering
  const filteredProviders = providers.filter((p) => {
    const matchesSearch =
      (p.name ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.specialty ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesSpecialty = specialtyFilter === 'all' || (p.specialty ?? '').includes(specialtyFilter);
    const matchesRisk = riskFilter === 'all' || getProviderRiskLevel(p) === riskFilter;

    return matchesSearch && matchesStatus && matchesSpecialty && matchesRisk;
  });

  const availableBadges = [
    'Top Prestataire',
    'Vérifié 100%',
    'Super Pro',
    'Garantie HomeCare',
    'Expert Espaces Verts',
    'Artisan Certifié',
  ];

  // Document action handlers
  const handleApproveDoc = (docId: string) => {
    if (!selectedProvider || !Array.isArray(selectedProvider.documents)) return;

    const updatedDocs = (selectedProvider.documents as any[]).map((d: any) =>
      d.id === docId ? { ...d, status: 'approved' as const } : d
    );
    const updatedProv = {
      ...selectedProvider,
      documents: updatedDocs,
      isVerified: updatedDocs.every((d: any) => d.status === 'approved'),
      status: updatedDocs.every((d: any) => d.status === 'approved')
        ? ('verified' as const)
        : selectedProvider.status,
      trustScore: Math.min(100, selectedProvider.trustScore + 15),
    };

    setSelectedProvider(updatedProv);
    setProviders((prev) => prev.map((p) => (p.id === updatedProv.id ? updatedProv : p)));
  };

  const handleRejectDoc = (docId: string) => {
    if (!selectedProvider || !Array.isArray(selectedProvider.documents)) return;

    const updatedDocs = (selectedProvider.documents as any[]).map((d: any) =>
      d.id === docId ? { ...d, status: 'rejected' as const } : d
    );
    const updatedProv = {
      ...selectedProvider,
      documents: updatedDocs,
      status: 'rejected' as const,
      isVerified: false,
    };

    setSelectedProvider(updatedProv);
    setProviders((prev) => prev.map((p) => (p.id === updatedProv.id ? updatedProv : p)));
  };

  const toggleBadge = (badge: string) => {
    if (!selectedProvider) return;
    const hasBadge = selectedProvider.badges.includes(badge);
    const newBadges = hasBadge
      ? selectedProvider.badges.filter((b) => b !== badge)
      : [...selectedProvider.badges, badge];

    const updatedProv = { ...selectedProvider, badges: newBadges };
    setSelectedProvider(updatedProv);
    setProviders((prev) => prev.map((p) => (p.id === updatedProv.id ? updatedProv : p)));
  };

  const getStatusBadge = (status: Provider['status']) => {
    switch (status) {
      case 'verified':
        return <span className="pm-status-badge verified">✓ Vérifié</span>;
      case 'pending':
        return <span className="pm-status-badge pending">⏳ En attente</span>;
      case 'rejected':
      case 'suspended':
        return <span className="pm-status-badge rejected">✕ Rejeté</span>;
      default:
        return null;
    }
  };

  const getTrustColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  return (
    <div className="provider-mgmt-container">
      {/* Header */}
      <div className="pm-header">
        <div className="pm-header-title">
          <h1>Gestion des Prestataires</h1>
          <p>Validation des profils, vérification des pièces justificatives et diagnostic de sécurité IA (XGBoost)</p>
        </div>
        <div>
          <button
            className="table-action-btn"
            style={{ background: '#2563EB', color: '#FFFFFF', padding: '10px 18px' }}
            onClick={() => alert('Inviter un nouveau professionnel')}
          >
            + Inviter un prestataire
          </button>
        </div>
      </div>

      {/* KPI Cards — Diagnostic IA Sécurité (Module 1) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <div
          onClick={() => setRiskFilter('all')}
          style={{
            padding: '16px',
            background: riskFilter === 'all' ? '#EFF6FF' : '#FFFFFF',
            border: `2px solid ${riskFilter === 'all' ? '#3B82F6' : '#E2E8F0'}`,
            borderRadius: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>Total Prestataires</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1E293B', marginTop: '4px' }}>{providers.length}</div>
          <div style={{ fontSize: '0.75rem', color: '#3B82F6', marginTop: '2px' }}>Tous profils confondus</div>
        </div>

        <div
          onClick={() => setRiskFilter('faible')}
          style={{
            padding: '16px',
            background: riskFilter === 'faible' ? '#F0FDF4' : '#FFFFFF',
            border: `2px solid ${riskFilter === 'faible' ? '#22C55E' : '#E2E8F0'}`,
            borderRadius: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 600 }}>🟢 Risque Faible (Sécurisé)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16A34A', marginTop: '4px' }}>
            {providers.filter((p) => getProviderRiskLevel(p) === 'faible').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>Profils fiables certifiés</div>
        </div>

        <div
          onClick={() => setRiskFilter('moyen')}
          style={{
            padding: '16px',
            background: riskFilter === 'moyen' ? '#FFFBEB' : '#FFFFFF',
            border: `2px solid ${riskFilter === 'moyen' ? '#F59E0B' : '#E2E8F0'}`,
            borderRadius: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#D97706', fontWeight: 600 }}>🟡 Risque Moyen (Surveillance)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#D97706', marginTop: '4px' }}>
            {providers.filter((p) => getProviderRiskLevel(p) === 'moyen').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>Vérification ponctuelle</div>
        </div>

        <div
          onClick={() => setRiskFilter('élevé')}
          style={{
            padding: '16px',
            background: riskFilter === 'élevé' ? '#FEF2F2' : '#FFFFFF',
            border: `2px solid ${riskFilter === 'élevé' ? '#EF4444' : '#E2E8F0'}`,
            borderRadius: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: '#DC2626', fontWeight: 600 }}>🔴 Risque Élevé (Urgent)</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#DC2626', marginTop: '4px' }}>
            {providers.filter((p) => getProviderRiskLevel(p) === 'élevé').length}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 600, marginTop: '2px' }}>Vérification requise ⚠️</div>
        </div>
      </div>

      {/* Toolbar: Search & Filters */}
      <div className="pm-toolbar">
        <div className="pm-search-input-wrap">
          <span className="pm-search-icon">🔍</span>
          <input
            type="text"
            className="pm-search-input"
            placeholder="Rechercher par nom, email, spécialité..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="pm-filter-group">
          <div>
            <label style={{ fontSize: '0.8rem', color: '#6B7280', marginRight: '6px' }}>Statut :</label>
            <select
              className="pm-select-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Tous les statuts</option>
              <option value="verified">Vérifiés</option>
              <option value="pending">En attente de revue</option>
              <option value="rejected">Rejetés / Suspendus</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: '#6B7280', marginRight: '6px' }}>Métier :</label>
            <select
              className="pm-select-filter"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
            >
              <option value="all">Toutes spécialités</option>
              <option value="Plomberie">Plomberie</option>
              <option value="Ménage">Ménage</option>
              <option value="Électricité">Électricité</option>
              <option value="Jardinage">Jardinage</option>
              <option value="Peinture">Peinture</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: '0.8rem', color: '#6B7280', marginRight: '6px' }}>Risque IA :</label>
            <select
              className="pm-select-filter"
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
            >
              <option value="all">Tous les risques</option>
              <option value="faible">🟢 Faible</option>
              <option value="moyen">🟡 Moyen</option>
              <option value="élevé">🔴 Élevé</option>
            </select>
          </div>
        </div>
      </div>

      {/* Provider List Table */}
      <div className="pm-table-card">
        <table className="pm-table">
          <thead>
            <tr>
              <th>Professionnel</th>
              <th>Spécialité</th>
              <th>Statut</th>
              <th>Score de Confiance</th>
              <th>Risque IA (XGBoost)</th>
              <th>Note & Missions</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProviders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }}>
                  Aucun prestataire ne correspond aux critères de recherche.
                </td>
              </tr>
            ) : (
              filteredProviders.map((prov) => (
                <tr key={prov.id}>
                  <td>
                    <div className="pm-user-cell">
                      <img src={prov.avatar} alt={prov.name} className="pm-avatar" />
                      <div>
                        <div className="pm-user-name">{prov.name}</div>
                        <div className="pm-user-email">{prov.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontWeight: 600 }}>{prov.specialty}</span>
                    <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      {prov.hourlyRate} € / heure
                    </div>
                  </td>
                  <td>{getStatusBadge(prov.status)}</td>
                  <td>
                    <div className="pm-trust-score">
                      <div className="trust-score-bar-bg">
                        <div
                          className="trust-score-bar-val"
                          style={{
                            width: `${prov.trustScore}%`,
                            backgroundColor: getTrustColor(prov.trustScore),
                          }}
                        ></div>
                      </div>
                      <span className="trust-score-text">{prov.trustScore}%</span>
                    </div>
                  </td>
                  <td>
                    {/* MODULE 1 — Risque IA Prestataire (XGBoost) */}
                    <ProviderRiskBadge
                      providerId={prov.id}
                      cancellationRate={(prov.trustScore && prov.trustScore < 60) ? 0.38 : ((prov.trustScore && prov.trustScore < 85) ? 0.12 : 0.03)}
                      delayCount={(prov.trustScore && prov.trustScore < 60) ? 6 : ((prov.trustScore && prov.trustScore < 85) ? 2 : 0)}
                      avgRating={prov.rating || 4.2}
                      disputeCount={prov.status === 'rejected' ? 4 : ((prov.trustScore && prov.trustScore < 60) ? 2 : 0)}
                      completedJobs={prov.completedJobs || 15}
                    />
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                      <span style={{ color: '#F59E0B' }}>★</span> {prov.rating}
                      <span style={{ color: '#6B7280', fontSize: '0.8rem', fontWeight: 'normal' }}>
                        ({prov.reviewsCount} avis)
                      </span>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      {prov.completedJobs} missions réalisées
                    </div>
                  </td>
                  <td>
                    <div className="pm-row-actions">
                      <button
                        className="pm-btn-icon"
                        onClick={() => setSelectedProvider(prov)}
                      >
                        Examiner dossier
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Bar */}
        <div className="pm-pagination-bar">
          <div>
            Affichage de <strong>1</strong> à <strong>{filteredProviders.length}</strong> sur{' '}
            <strong>{providers.length}</strong> prestataires
          </div>
          <div className="pm-page-btns">
            <button
              className="pm-page-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(1)}
            >
              ‹
            </button>
            <button className="pm-page-btn active">1</button>
            <button className="pm-page-btn">2</button>
            <button className="pm-page-btn">›</button>
          </div>
        </div>
      </div>

      {/* Provider Detail & Documents Review Modal */}
      {selectedProvider && (
        <div className="pm-modal-overlay" onClick={() => setSelectedProvider(null)}>
          <div className="pm-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pm-modal-header">
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <img
                  src={selectedProvider.avatar}
                  alt={selectedProvider.name}
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover' }}
                />
                <div>
                  <h2 style={{ margin: '0 0 4px 0', fontSize: '1.4rem' }}>
                    {selectedProvider.name}
                  </h2>
                  <div style={{ fontSize: '0.88rem', color: '#6B7280' }}>
                    {selectedProvider.specialty} • {selectedProvider.location}
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                    {getStatusBadge(selectedProvider.status)}
                    <span style={{ fontSize: '0.82rem', color: '#4B5563', alignSelf: 'center' }}>
                      Inscrit le {selectedProvider.createdAt}
                    </span>
                  </div>
                </div>
              </div>
              <button className="pm-modal-close" onClick={() => setSelectedProvider(null)}>
                ✕
              </button>
            </div>

            {/* Contact details row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '12px',
                padding: '12px 16px',
                background: '#F3F4F6',
                borderRadius: '10px',
                fontSize: '0.85rem',
              }}
            >
              <div>
                <strong>Téléphone :</strong> {selectedProvider.phone}
              </div>
              <div>
                <strong>Email :</strong> {selectedProvider.email}
              </div>
              <div>
                <strong>Tarif horaire :</strong> {selectedProvider.hourlyRate} €/h
              </div>
            </div>

            {/* MODULE 1 — Diagnostic IA Risque & Sécurité (XGBoost) */}
            <div
              style={{
                marginTop: '16px',
                padding: '16px',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.3rem' }}>🔐</span>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#1E293B' }}>
                      Diagnostic Prédictif IA — Sécurité & Confiance (XGBoost)
                    </h3>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      Analyse automatique du comportement, des litiges, des retards et du taux d'annulation
                    </span>
                  </div>
                </div>
                <ProviderRiskBadge
                  providerId={selectedProvider.id}
                  cancellationRate={(selectedProvider.trustScore && selectedProvider.trustScore < 60) ? 0.38 : ((selectedProvider.trustScore && selectedProvider.trustScore < 85) ? 0.12 : 0.03)}
                  delayCount={(selectedProvider.trustScore && selectedProvider.trustScore < 60) ? 6 : ((selectedProvider.trustScore && selectedProvider.trustScore < 85) ? 2 : 0)}
                  avgRating={selectedProvider.rating || 4.2}
                  disputeCount={selectedProvider.status === 'rejected' ? 4 : ((selectedProvider.trustScore && selectedProvider.trustScore < 60) ? 2 : 0)}
                  completedJobs={selectedProvider.completedJobs || 15}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(5, 1fr)',
                  gap: '8px',
                  marginTop: '12px',
                  padding: '10px',
                  background: '#FFFFFF',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  fontSize: '0.8rem',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.72rem' }}>Taux annulation</div>
                  <strong style={{ color: (selectedProvider.trustScore && selectedProvider.trustScore < 60) ? '#EF4444' : '#10B981' }}>
                    {(selectedProvider.trustScore && selectedProvider.trustScore < 60) ? '38%' : ((selectedProvider.trustScore && selectedProvider.trustScore < 85) ? '12%' : '3%')}
                  </strong>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.72rem' }}>Retards signalés</div>
                  <strong style={{ color: (selectedProvider.trustScore && selectedProvider.trustScore < 60) ? '#EF4444' : '#1E293B' }}>
                    {(selectedProvider.trustScore && selectedProvider.trustScore < 60) ? '6 retards' : ((selectedProvider.trustScore && selectedProvider.trustScore < 85) ? '2 retards' : '0 retard')}
                  </strong>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.72rem' }}>Note certifiée</div>
                  <strong>★ {selectedProvider.rating || 4.5} / 5</strong>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.72rem' }}>Litiges confirmés</div>
                  <strong style={{ color: selectedProvider.status === 'rejected' ? '#EF4444' : '#10B981' }}>
                    {selectedProvider.status === 'rejected' ? '4 litiges' : '0 litige'}
                  </strong>
                </div>
                <div>
                  <div style={{ color: '#64748B', fontSize: '0.72rem' }}>Missions validées</div>
                  <strong>{selectedProvider.completedJobs || 12} faites</strong>
                </div>
              </div>
            </div>

            {/* Document Verification Section */}
            <div className="pm-docs-section">
              <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem' }}>
                Dossier de Pièces Justificatives
              </h3>
              <p style={{ margin: 0, fontSize: '0.85rem', color: '#6B7280' }}>
                Contrôlez les justificatifs d’identité, assurances et immatriculations professionnelles.
              </p>

              <div className="pm-docs-grid">
                {Array.isArray(selectedProvider.documents) &&
                  (selectedProvider.documents as ProviderDocument[]).map((doc: ProviderDocument) => (
                  <div key={doc.id} className="pm-doc-card">
                    <div>
                      <div className="doc-info-title">
                        <span>📄</span>
                        <span>{doc.title}</span>
                      </div>
                      <div className="doc-info-sub">
                        Soumis le {doc.submittedAt} • Statut :{' '}
                        <strong
                          style={{
                            color:
                              doc.status === 'approved'
                                ? '#059669'
                                : doc.status === 'rejected'
                                ? '#DC2626'
                                : '#D97706',
                          }}
                        >
                          {doc.status === 'approved'
                            ? 'Validé'
                            : doc.status === 'rejected'
                            ? 'Rejeté'
                            : 'En cours de revue'}
                        </strong>
                      </div>
                      {doc.notes && (
                        <div style={{ fontSize: '0.78rem', color: '#B45309', marginTop: '4px' }}>
                          ⚠️ Note : {doc.notes}
                        </div>
                      )}
                    </div>

                    <div className="doc-action-btns">
                      <button
                        className="pm-btn-icon"
                        onClick={() => alert(`Visualisation du document : ${doc.title}`)}
                      >
                        👁️ Voir
                      </button>
                      <button
                        className="btn-doc-approve"
                        onClick={() => handleApproveDoc(doc.id)}
                      >
                        ✓ Approuver
                      </button>
                      <button
                        className="btn-doc-reject"
                        onClick={() => handleRejectDoc(doc.id)}
                      >
                        ✕ Rejeter
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Badge Management Section */}
            <div className="pm-badge-selector-wrap">
              <h3 style={{ margin: '0 0 4px 0', fontSize: '1rem' }}>Badges de Confiance</h3>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#6B7280' }}>
                Cliquez pour attribuer ou retirer un badge visible par les clients :
              </p>

              <div className="pm-badges-list">
                {availableBadges.map((badge) => {
                  const isAssigned = selectedProvider.badges.includes(badge);
                  return (
                    <button
                      key={badge}
                      type="button"
                      className={`pm-badge-pill ${isAssigned ? 'assigned' : ''}`}
                      onClick={() => toggleBadge(badge)}
                    >
                      {isAssigned ? '✓ ' : '+ '}
                      {badge}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '24px',
                gap: '12px',
              }}
            >
              <button
                className="table-action-btn"
                style={{ padding: '10px 20px' }}
                onClick={() => setSelectedProvider(null)}
              >
                Fermer
              </button>
              <button
                className="table-action-btn"
                style={{
                  background: '#2563EB',
                  color: '#FFFFFF',
                  padding: '10px 20px',
                }}
                onClick={() => {
                  alert('Modifications du profil enregistrées avec succès.');
                  setSelectedProvider(null);
                }}
              >
                Enregistrer les décisions
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProviderManagement;
