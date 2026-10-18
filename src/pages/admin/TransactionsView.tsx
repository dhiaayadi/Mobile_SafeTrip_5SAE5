import React, { useState, useEffect } from 'react';
import './TransactionsView.css';

interface TransactionItem {
  id: string;
  type: string; // PAIEMENT, VERSEMENT, COMMISSION, REMBOURSEMENT
  amount: number;
  description: string;
  created_at: string;
  payment_id: string;
  payment_status: string;
  carte_marque: string;
  last4: string;
  stripe_payment_intent_id: string;
  booking_id: string;
  booking_ref: string;
  service_category: string;
  client_first_name: string;
  client_last_name: string;
  provider_first_name: string;
  provider_last_name: string;
}

export const TransactionsView: React.FC = () => {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('homecare_token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/payments/transactions?limit=50', { headers });
      if (res.ok) {
        const data = await res.json();
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error('Erreur chargement transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // Calculs synthétiques
  const totalVolume = transactions
    .filter((t) => t.type === 'PAIEMENT')
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalCommissions = transactions
    .filter((t) => t.type === 'COMMISSION')
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalPayouts = transactions
    .filter((t) => t.type === 'VERSEMENT')
    .reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const totalRefunds = transactions
    .filter((t) => t.type === 'REMBOURSEMENT')
    .reduce((acc, curr) => acc + Math.abs(Number(curr.amount) || 0), 0);

  return (
    <div className="transactions-view-container">
      <div className="tx-header">
        <div>
          <h1>Journal des Transactions & Escrow</h1>
          <p>Flux financiers réels enregistrés via Stripe Webhooks (tables payments & transactions)</p>
        </div>
        <button
          className="admin-btn secondary"
          onClick={fetchTransactions}
          style={{ padding: '8px 16px', background: '#F3F4F6', border: '1px solid #D1D5DB', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
        >
          🔄 Actualiser
        </button>
      </div>

      <div className="tx-stats-grid">
        <div className="tx-stat-box">
          <div className="tx-stat-title">Volume Brut Encaissé</div>
          <div className="tx-stat-val" style={{ color: '#2563EB' }}>
            {totalVolume.toFixed(2)} €
          </div>
        </div>
        <div className="tx-stat-box">
          <div className="tx-stat-title">Commissions HomeCare</div>
          <div className="tx-stat-val" style={{ color: '#F59E0B' }}>
            {totalCommissions.toFixed(2)} €
          </div>
        </div>
        <div className="tx-stat-box">
          <div className="tx-stat-title">Versé aux Prestataires</div>
          <div className="tx-stat-val" style={{ color: '#10B981' }}>
            {totalPayouts.toFixed(2)} €
          </div>
        </div>
        <div className="tx-stat-box">
          <div className="tx-stat-title">Remboursements</div>
          <div className="tx-stat-val" style={{ color: '#EF4444' }}>
            {totalRefunds.toFixed(2)} €
          </div>
        </div>
      </div>

      <div className="tx-table-card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#6B7280' }}>
            Chargement des transactions depuis la base PostgreSQL...
          </div>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 20px', color: '#6B7280' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>💳</div>
            <strong>Aucune transaction financière pour le moment.</strong>
            <p style={{ margin: '6px 0 0 0', fontSize: '0.88rem' }}>
              Les transactions apparaîtront automatiquement dès qu'un paiement Stripe sera validé par webhook.
            </p>
          </div>
        ) : (
          <table className="tx-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Montant</th>
                <th>Réservation</th>
                <th>Client / Prestataire</th>
                <th>Détails Stripe</th>
                <th>Date & Heure</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const badgeClass = tx.type?.toLowerCase() || 'paiement';
                const clientName = `${tx.client_first_name || ''} ${tx.client_last_name || ''}`.trim() || 'Client';
                const provName = `${tx.provider_first_name || ''} ${tx.provider_last_name || ''}`.trim() || 'Prestataire';
                const dateStr = tx.created_at ? new Date(tx.created_at).toLocaleString('fr-FR') : 'N/A';

                return (
                  <tr key={tx.id}>
                    <td>
                      <span className={`tx-badge ${badgeClass}`}>{tx.type}</span>
                    </td>
                    <td style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      {Number(tx.amount).toFixed(2)} €
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: '#2563EB' }}>
                        {tx.booking_ref || (tx.booking_id ? tx.booking_id.slice(0, 8) : 'N/A')}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                        {tx.service_category || 'Service'}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem' }}>
                        👤 <strong>{clientName}</strong>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                        🛠️ {provName}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', color: '#374151' }}>
                        {tx.carte_marque ? `${tx.carte_marque.toUpperCase()} •••• ${tx.last4}` : 'Stripe Payment'}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#9CA3AF', fontFamily: 'monospace' }}>
                        {tx.stripe_payment_intent_id ? tx.stripe_payment_intent_id.slice(0, 15) + '...' : ''}
                      </div>
                    </td>
                    <td style={{ color: '#6B7280', fontSize: '0.82rem' }}>
                      {dateStr}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default TransactionsView;
