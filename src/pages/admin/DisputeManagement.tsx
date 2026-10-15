import React, { useState } from 'react';
import type { DisputeItem, DisputeStatus } from '../../types';
import './DisputeManagement.css';

export const DisputeManagement: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<'all' | DisputeStatus>('all');
  const [resolutionChoice, setResolutionChoice] = useState<
    'full_refund' | 'partial_refund' | 'payout_provider' | 'mediation'
  >('full_refund');
  const [partialAmount, setPartialAmount] = useState<number>(45);
  const [resolutionNotes, setResolutionNotes] = useState<string>('');

  const [disputes, setDisputes] = useState<DisputeItem[]>([
    {
      id: 'DISP-801',
      bookingId: 'HC-2026-8938',
      serviceTitle: 'Peinture salon 25m²',
      reportedBy: {
        id: 'client-105',
        name: 'Antoine Morel',
        role: 'client',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
      },
      accusedParty: {
        id: 'prov-205',
        name: 'Damien Vasseur',
        role: 'provider',
      },
      reason: 'uncompleted_work',
      description:
        'Le peintre a quitté le chantier après avoir posé une seule sous-couche non uniforme, en laissant des traces de peinture sur le parquet sans bâche de protection. Il ne répond plus au téléphone depuis 48h.',
      disputedAmount: 340.0,
      status: 'open',
      createdAt: '14 Octobre 2026',
      updatedAt: '15 Octobre 2026',
      evidenceUrls: [
        'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
      ],
    },
    {
      id: 'DISP-802',
      bookingId: 'HC-2026-8920',
      serviceTitle: 'Réparation chauffe-eau électrique',
      reportedBy: {
        id: 'client-108',
        name: 'Sandrine Bernard',
        role: 'client',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&q=80',
      },
      accusedParty: {
        id: 'prov-202',
        name: 'Marc Dupont',
        role: 'provider',
      },
      reason: 'delay_absence',
      description:
        'Le prestataire a eu un empêchement de santé et a décalé le rendez-vous de 2 heures. La cliente demande une compensation pour le temps d’attente.',
      disputedAmount: 50.0,
      status: 'in_investigation',
      createdAt: '13 Octobre 2026',
      updatedAt: '14 Octobre 2026',
    },
    {
      id: 'DISP-803',
      bookingId: 'HC-2026-8911',
      serviceTitle: 'Débroussaillage grand jardin',
      reportedBy: {
        id: 'prov-204',
        name: 'Julien Lefebvre',
        role: 'provider',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80',
      },
      accusedParty: {
        id: 'client-112',
        name: 'Bernard Lambert',
        role: 'client',
      },
      reason: 'other',
      description:
        'Le client refuse de valider la fin de chantier sous prétexte que des gravats déjà présents avant la prestation n’ont pas été emportés.',
      disputedAmount: 180.0,
      status: 'resolved',
      createdAt: '10 Octobre 2026',
      updatedAt: '12 Octobre 2026',
      resolution: {
        decision: 'payout_provider',
        amountResolved: 180.0,
        notes: 'Prestation conforme au devis initial. Les gravats antérieurs ne figuraient pas au contrat.',
        resolvedAt: '12 Octobre 2026',
      },
    },
  ]);

  const [selectedDisputeId, setSelectedDisputeId] = useState<string>('DISP-801');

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
        return <span className="dispute-status-pill in_investigation">🟠 En instruction</span>;
      case 'resolved':
        return <span className="dispute-status-pill resolved">🟢 Résolu</span>;
      case 'closed':
        return <span className="dispute-status-pill closed">⚪ Fermé</span>;
    }
  };

  const handleResolveDispute = () => {
    const updated = disputes.map((d) => {
      if (d.id === selectedDispute.id) {
        return {
          ...d,
          status: 'resolved' as const,
          resolution: {
            decision: resolutionChoice,
            amountResolved: resolutionChoice === 'partial_refund' ? partialAmount : d.disputedAmount,
            notes: resolutionNotes || 'Résolution validée par l’administrateur HomeCare.',
            resolvedAt: 'Aujourd’hui',
          },
        };
      }
      return d;
    });

    setDisputes(updated);
    alert('Litige résolu avec succès et notification envoyée aux deux parties.');
  };

  const handleInvestigate = () => {
    const updated = disputes.map((d) => {
      if (d.id === selectedDispute.id) {
        return { ...d, status: 'in_investigation' as const };
      }
      return d;
    });
    setDisputes(updated);
  };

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

          {filteredDisputes.map((item) => (
            <div
              key={item.id}
              className={`dispute-card-item ${selectedDisputeId === item.id ? 'selected' : ''}`}
              onClick={() => setSelectedDisputeId(item.id)}
            >
              <div className="dispute-card-header">
                <span className="dispute-id-badge">{item.id}</span>
                {getStatusPill(item.status)}
              </div>

              <div className="dispute-booking-title">{item.serviceTitle}</div>

              <div className="dispute-parties-row">
                <span>Signalé par : <strong>{item.reportedBy.name}</strong></span>
                <span>•</span>
                <span>Contre : <strong>{item.accusedParty.name}</strong></span>
              </div>

              <div className="dispute-amount-row">
                <span style={{ color: '#6B7280' }}>Date : {item.createdAt}</span>
                <span style={{ fontWeight: 800, color: '#EF4444' }}>
                  {item.disputedAmount.toFixed(2)} € bloqués
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Column: Dispute Detail View */}
        {selectedDispute && (
          <div className="dispute-detail-card">
            <div className="detail-header-block">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#2563EB', fontWeight: 700, fontSize: '0.9rem' }}>
                  Dossier {selectedDispute.id} • Réservation {selectedDispute.bookingId}
                </span>
                {getStatusPill(selectedDispute.status)}
              </div>
              <h2 style={{ margin: '8px 0 0 0', fontSize: '1.4rem' }}>
                {selectedDispute.serviceTitle}
              </h2>
            </div>

            <div className="detail-booking-meta">
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Partie plaignante
                </span>
                <strong>{selectedDispute.reportedBy.name}</strong> (
                {selectedDispute.reportedBy.role === 'client' ? 'Client' : 'Prestataire'})
              </div>
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Partie adverse
                </span>
                <strong>{selectedDispute.accusedParty.name}</strong>
              </div>
              <div>
                <span style={{ color: '#6B7280', fontSize: '0.8rem', display: 'block' }}>
                  Montant sous séquestre
                </span>
                <strong style={{ color: '#2563EB', fontSize: '1.05rem' }}>
                  {selectedDispute.disputedAmount.toFixed(2)} €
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
                  <div className="dispute-tl-time">{selectedDispute.createdAt} - 16:30</div>
                  <div className="dispute-tl-text">
                    Réclamation ouverte par {selectedDispute.reportedBy.name}. Séquestre des fonds gelé.
                  </div>
                </div>
                <div className="dispute-tl-item">
                  <div className="dispute-tl-dot"></div>
                  <div className="dispute-tl-time">{selectedDispute.updatedAt} - 09:15</div>
                  <div className="dispute-tl-text">
                    Notification automatique transmise à {selectedDispute.accusedParty.name}.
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
                      Rendre {selectedDispute.disputedAmount.toFixed(2)} € au client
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
                    >
                      Ouvrir une enquête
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
                  >
                    Valider l'arbitrage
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
