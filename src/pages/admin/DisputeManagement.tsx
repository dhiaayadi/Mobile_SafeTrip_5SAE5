import React, { useState, useEffect, useContext } from 'react';
import type { DisputeItem, DisputeStatus } from '../../types';
import { AuthContext } from '../../App';
import './DisputeManagement.css';

const API_URL = 'http://localhost:5000/api';

export const DisputeManagement: React.FC = () => {
  const { user } = useContext(AuthContext);
  const [statusFilter, setStatusFilter] = useState<'all' | DisputeStatus>('all');
  const [resolutionChoice, setResolutionChoice] = useState<
    'full_refund' | 'partial_refund' | 'payout_provider' | 'mediation'
  >('full_refund');
  const [partialAmount, setPartialAmount] = useState<number>(45);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');

  const [disputes, setDisputes] = useState<DisputeItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const [selectedDisputeId, setSelectedDisputeId] = useState<string>('');

  // Fetch disputes from API
  const fetchDisputes = async () => {
    try {
      setError('');
      const token = localStorage.getItem('homecare_token');
      if (!token) {
        setError('Vous devez être connecté pour accéder aux litiges');
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_URL}/disputes?limit=100`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur lors du chargement des litiges');
      }

      const data = await response.json();
      const fetchedDisputes: DisputeItem[] = (data.disputes || []).map((d: any) => ({
        ...d,
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleDateString('fr-FR', {
          day: 'numeric', month: 'long', year: 'numeric'
        }) : '',
        updatedAt: d.updatedAt ? new Date(d.updatedAt).toLocaleDateString('fr-FR', {
          day: 'numeric', month: 'long', year: 'numeric'
        }) : '',
        disputedAmount: d.disputedAmount ?? d.amount ?? 0,
        reportedBy: d.reportedBy || { id: '', name: d.reporterName || 'Inconnu', role: d.reporterRole || 'client' },
        accusedParty: d.accusedParty || null,
        resolution: d.resolution ? {
          ...d.resolution,
          resolvedAt: d.resolution.resolvedAt
            ? new Date(d.resolution.resolvedAt).toLocaleDateString('fr-FR', {
                day: 'numeric', month: 'long', year: 'numeric'
              })
            : 'Date inconnue',
        } : undefined,
      }));

      setDisputes(fetchedDisputes);

      // Select first dispute if none selected
      if (!selectedDisputeId && fetchedDisputes.length > 0) {
        setSelectedDisputeId(fetchedDisputes[0].id);
      }
    } catch (err: any) {
      console.error('Fetch disputes error:', err);
      setError(err.message || 'Erreur de connexion au serveur');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const selectedDispute = disputes.find((d) => d.id === selectedDisputeId) || disputes[0];

  const filteredDisputes = disputes.filter((d) => {
    if (statusFilter === 'all') return true;
    return d.status === statusFilter;
  });

  const getReasonLabel = (reason: string) => {
    switch (reason) {
      case 'uncompleted_work':
        return 'Travail incomplet / abandon de chantier';
      case 'delay_absence':
        return 'Retard important ou absence injustifiée';
      case 'property_damage':
        return 'Dégâts matériels causés au domicile';
      case 'overcharging':
        return 'Divergence tarifaire / surfacturation';
      case 'poor_quality':
        return 'Qualité non conforme aux normes';
      default:
        return 'Autre litige';
    }
  };

  const getStatusPill = (status: DisputeStatus) => {
    switch (status) {
      case 'open':
        return <span className="dispute-status-pill open">🔴 Ouvert</span>;
      case 'in_investigation':
      case 'investigating':
        return <span className="dispute-status-pill in_investigation">🟠 En instruction</span>;
      case 'resolved':
        return <span className="dispute-status-pill resolved">🟢 Résolu</span>;
      case 'closed':
        return <span className="dispute-status-pill closed">⚪ Fermé</span>;
      default:
        return null;
    }
  };

  const handleResolveDispute = async () => {
    if (!selectedDispute) return;
    setActionLoading(true);

    try {
      const token = localStorage.getItem('homecare_token');
      const response = await fetch(`${API_URL}/disputes/${selectedDispute.id}/resolve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision: resolutionChoice,
          amountResolved: resolutionChoice === 'partial_refund' ? partialAmount : selectedDispute.disputedAmount,
          notes: resolutionNotes || 'Résolution validée par l\'administrateur HomeCare.',
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur lors de la résolution');
      }

      alert('Litige résolu avec succès et notification envoyée aux deux parties.');
      // Refresh disputes from API
      setLoading(true);
      await fetchDisputes();
      setResolutionNotes('');
    } catch (err: any) {
      console.error('Resolve dispute error:', err);
      alert('Erreur: ' + (err.message || 'Impossible de résoudre le litige'));
    } finally {
      setActionLoading(false);
    }
  };

  const handleInvestigate = async () => {
    if (!selectedDispute) return;
    setActionLoading(true);

    try {
      const token = localStorage.getItem('homecare_token');
      const response = await fetch(`${API_URL}/disputes/${selectedDispute.id}/investigate`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Erreur lors de l\'ouverture de l\'enquête');
      }

      // Refresh disputes from API
      setLoading(true);
      await fetchDisputes();
    } catch (err: any) {
      console.error('Investigate dispute error:', err);
      alert('Erreur: ' + (err.message || 'Impossible d\'ouvrir l\'enquête'));
    } finally {
      setActionLoading(false);
    }
  };

  // Loading state
  if (loading && disputes.length === 0) {
    return (
      <div className="disputes-container">
        <div className="disputes-header">
          <div className="disputes-header-title">
            <h1>Gestion des Litiges & Médiations</h1>
            <p>Chargement des réclamations...</p>
          </div>
        </div>
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6B7280' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>⏳</div>
          <p>Chargement des litiges en cours...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && disputes.length === 0) {
    return (
      <div className="disputes-container">
        <div className="disputes-header">
          <div className="disputes-header-title">
            <h1>Gestion des Litiges & Médiations</h1>
            <p>Erreur de chargement</p>
          </div>
        </div>
        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#EF4444' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>❌</div>
          <p>{error}</p>
          <button
            onClick={() => { setLoading(true); setError(''); fetchDisputes(); }}
            style={{
              marginTop: '16px', padding: '10px 24px',
              background: '#2563EB', color: '#fff', border: 'none',
              borderRadius: '8px', cursor: 'pointer', fontSize: '0.9rem',
            }}
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="disputes-container">
      {/* Header */}
      <div className="disputes-header">
        <div className="disputes-header-title">
          <h1>Gestion des Litiges & Médiations</h1>
          <p>Arbitrage des réclamations, gestion du séquestre bancaire et résolutions amiables</p>
        </div>
      </div>

      {/* Main Grid */}
      <div className="disputes-layout-grid">
        {/* Left Column: Filter Tabs & List */}
        <div className="disputes-list-panel">
          <div className="disputes-filter-pills">
            <button
              className={`dispute-tab-pill ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Tous ({disputes.length})
            </button>
            <button
              className={`dispute-tab-pill ${statusFilter === 'open' ? 'active' : ''}`}
              onClick={() => setStatusFilter('open')}
            >
              Ouverts ({disputes.filter((d) => d.status === 'open').length})
            </button>
            <button
              className={`dispute-tab-pill ${statusFilter === 'in_investigation' ? 'active' : ''}`}
              onClick={() => setStatusFilter('in_investigation')}
            >
              En cours
            </button>
            <button
              className={`dispute-tab-pill ${statusFilter === 'resolved' ? 'active' : ''}`}
              onClick={() => setStatusFilter('resolved')}
            >
              Résolus
            </button>
          </div>

          {filteredDisputes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#9CA3AF' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📭</div>
              <p>Aucun litige trouvé</p>
            </div>
          ) : (
            filteredDisputes.map((item) => (
              <div
                key={item.id}
                className={`dispute-card-item ${selectedDisputeId === item.id ? 'selected' : ''}`}
                onClick={() => setSelectedDisputeId(item.id)}
              >
                <div className="dispute-card-header">
                  <span className="dispute-id-badge">{item.id.substring(0, 8)}...</span>
                  {getStatusPill(item.status)}
                </div>

                <div className="dispute-booking-title">{item.serviceTitle || item.reason}</div>

                <div className="dispute-parties-row">
                  <span>Signalé par : <strong>{item.reportedBy?.name ?? 'Inconnu'}</strong></span>
                  <span>•</span>
                  <span>Contre : <strong>{item.accusedParty?.name ?? '—'}</strong></span>
                </div>

                <div className="dispute-amount-row">
                  <span style={{ color: '#6B7280' }}>Date : {item.createdAt}</span>
                  <span style={{ fontWeight: 800, color: '#EF4444' }}>
                    {(item.disputedAmount ?? 0).toFixed(2)} € bloqués
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Right Column: Dispute Detail View */}
        {selectedDispute && (
          <div className="dispute-detail-card">
            <div className="detail-header-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#2563EB', fontWeight: 700, fontSize: '0.9rem' }}>
                  Dossier {selectedDispute.id.substring(0, 8)}... • Réservation {selectedDispute.bookingId || '—'}
                </span>
                {getStatusPill(selectedDispute.status)}
              </div>
              <h2 style={{ margin: '8px 0 0 0', fontSize: '1.4rem' }}>
                {selectedDispute.serviceTitle || selectedDispute.reason}
              </h2>
            </div>

            <div className="detail-booking-meta">
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Partie plaignante
                </span>
                <strong>{selectedDispute.reportedBy?.name || 'Inconnu'}</strong> (
                {selectedDispute.reportedBy?.role === 'client' ? 'Client' : 'Prestataire'})
              </div>
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Partie adverse
                </span>
                <strong>{selectedDispute.accusedParty?.name ?? '—'}</strong>
              </div>
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Montant sous séquestre
                </span>
                <strong style={{ color: '#2563EB', fontSize: '1.05rem' }}>
                  {(selectedDispute.disputedAmount ?? 0).toFixed(2)} €
                </strong>
              </div>
            </div>

            {/* Reason and Description */}
            <div className="dispute-reason-badge">{getReasonLabel(selectedDispute.reason)}</div>
            <div className="dispute-desc-box">
              <div style={{ fontWeight: 700, marginBottom: '6px' }}>Exposé des faits :</div>
              {selectedDispute.description}
            </div>

            {/* Evidence Photo */}
            {selectedDispute.evidenceUrls && selectedDispute.evidenceUrls.length > 0 && (
              <div style={{ marginBottom: '24px' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 700, marginBottom: '8px' }}>
                  Pièces à conviction fournies (Photos du chantier) :
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                  {selectedDispute.evidenceUrls.map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt="Preuve"
                      style={{
                        width: '140px',
                        height: '90px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        border: '1px solid #D1D5DB',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Timeline */}
            <div className="dispute-timeline-section">
              <div style={{ fontSize: '0.95rem', fontWeight: 700 }}>Historique de la réclamation</div>
              <div className="dispute-timeline-list">
                <div className="dispute-tl-item">
                  <div className="dispute-tl-dot"></div>
                  <div className="dispute-tl-time">{selectedDispute.createdAt}</div>
                  <div className="dispute-tl-text">
                    Réclamation ouverte par {selectedDispute.reportedBy?.name || 'Inconnu'}. Séquestre des fonds gelé.
                  </div>
                </div>
                <div className="dispute-tl-item">
                  <div className="dispute-tl-dot"></div>
                  <div className="dispute-tl-time">{selectedDispute.updatedAt}</div>
                  <div className="dispute-tl-text">
                    Notification automatique transmise à {selectedDispute.accusedParty?.name ?? '—'}.
                  </div>
                </div>
              </div>
            </div>

            {/* Resolution Form or Result */}
            {selectedDispute.status === 'resolved' && selectedDispute.resolution ? (
              <div
                style={{
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <div style={{ fontWeight: 700, color: '#065F46', marginBottom: '6px' }}>
                  ✓ Litige clôturé et résolu ({selectedDispute.resolution.resolvedAt})
                </div>
                <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#047857' }}>
                  Décision prise :{' '}
                  <strong>
                    {selectedDispute.resolution.decision === 'full_refund'
                      ? 'Remboursement intégral du client'
                      : selectedDispute.resolution.decision === 'payout_provider'
                      ? 'Déblocage des fonds au prestataire'
                      : 'Accord amiable / geste commercial'}
                  </strong>
                </p>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#065F46' }}>
                  Motif : {selectedDispute.resolution.notes}
                </p>
              </div>
            ) : (
              <div className="resolution-section">
                <h3>Formuler une décision d'arbitrage</h3>

                <div className="resolution-choices-grid">
                  <div
                    className={`resolution-radio-box ${
                      resolutionChoice === 'full_refund' ? 'active' : ''
                    }`}
                    onClick={() => setResolutionChoice('full_refund')}
                  >
                    <strong>🔄 Remboursement Intégral</strong>
                    <span style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      Rendre {(selectedDispute.disputedAmount ?? 0).toFixed(2)} € au client
                    </span>
                  </div>

                  <div
                    className={`resolution-radio-box ${
                      resolutionChoice === 'partial_refund' ? 'active' : ''
                    }`}
                    onClick={() => setResolutionChoice('partial_refund')}
                  >
                    <strong>⚖️ Remboursement Partiel</strong>
                    <span style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      Partage équitable des fonds
                    </span>
                  </div>

                  <div
                    className={`resolution-radio-box ${
                      resolutionChoice === 'payout_provider' ? 'active' : ''
                    }`}
                    onClick={() => setResolutionChoice('payout_provider')}
                  >
                    <strong>💰 Débloquer au Prestataire</strong>
                    <span style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      Verser l'intégralité des honoraires
                    </span>
                  </div>

                  <div
                    className={`resolution-radio-box ${
                      resolutionChoice === 'mediation' ? 'active' : ''
                    }`}
                    onClick={() => setResolutionChoice('mediation')}
                  >
                    <strong>🤝 Médiation & Avoir</strong>
                    <span style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      Geste commercial de la plateforme
                    </span>
                  </div>
                </div>

                {resolutionChoice === 'partial_refund' && (
                  <div style={{ marginBottom: '14px' }}>
                    <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                      Montant à rembourser au client (€) :
                    </label>
                    <input
                      type="number"
                      value={partialAmount}
                      max={selectedDispute.disputedAmount}
                      onChange={(e) => setPartialAmount(Number(e.target.value))}
                      style={{
                        padding: '8px',
                        borderRadius: '6px',
                        border: '1px solid #D1D5DB',
                        marginLeft: '10px',
                        width: '100px',
                      }}
                    />
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                    Notes de clôture & motivation juridique :
                  </label>
                  <textarea
                    placeholder="Précisez la motivation de la décision..."
                    value={resolutionNotes}
                    onChange={(e) => setResolutionNotes(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      borderRadius: '8px',
                      border: '1px solid #D1D5DB',
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>

                <div className="resolution-action-bar">
                  {selectedDispute.status === 'open' && (
                    <button
                      className="table-action-btn"
                      style={{ padding: '10px 16px' }}
                      onClick={handleInvestigate}
                      disabled={actionLoading}
                    >
                      {actionLoading ? '⏳ En cours...' : 'Ouvrir une enquête'}
                    </button>
                  )}
                  <button
                    className="table-action-btn"
                    style={{
                      background: '#10B981',
                      color: '#FFFFFF',
                      padding: '10px 20px',
                      fontWeight: 700,
                    }}
                    onClick={handleResolveDispute}
                    disabled={actionLoading}
                  >
                    {actionLoading ? '⏳ En cours...' : 'Valider l\'arbitrage'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DisputeManagement;
