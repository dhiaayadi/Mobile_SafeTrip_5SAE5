/**
 * ProviderRiskBadge.tsx
 * MODULE 1 — Badge de risque IA affiché sur chaque prestataire (admin)
 */
import React, { useEffect, useState } from 'react';
import { getRiskScore, type RiskScoreResponse } from '../../services/aiService';

interface Props {
  providerId: string;
  cancellationRate?: number;
  delayCount?: number;
  avgRating?: number;
  disputeCount?: number;
  completedJobs?: number;
}

export const ProviderRiskBadge: React.FC<Props> = ({
  cancellationRate = 0.05,
  delayCount = 0,
  avgRating = 4.5,
  disputeCount = 0,
  completedJobs = 50,
}) => {
  const [result, setResult] = useState<RiskScoreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getRiskScore({
      cancellation_rate: cancellationRate,
      delay_count: delayCount,
      avg_rating: avgRating,
      dispute_count: disputeCount,
      completed_jobs: completedJobs,
    })
      .then((r) => { if (!cancelled) { setResult(r); setLoading(false); } })
      .catch(() => { if (!cancelled) { setError(true); setLoading(false); } });
    return () => { cancelled = true; };
  }, [cancellationRate, delayCount, avgRating, disputeCount, completedJobs]);

  if (loading) return (
    <span style={styles.badge('#94A3B8')}>⏳ IA...</span>
  );
  if (error || !result) return (
    <span style={styles.badge('#94A3B8')}>— Risque</span>
  );

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
      <span
        style={styles.badge(result.color)}
        title={`Confiance: ${Math.round(result.confidence * 100)}% | Probabilité élevé: ${Math.round(result.probabilities['élevé'] * 100)}%`}
      >
        {result.icon} Risque {result.risk_level}
      </span>
      {/* Barre de score */}
      <div style={{ width: '80px', height: '4px', background: '#E2E8F0', borderRadius: '2px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${Math.round(result.risk_score * 100)}%`,
          background: result.color,
          borderRadius: '2px',
          transition: 'width 0.4s ease'
        }} />
      </div>
    </div>
  );
};

const styles = {
  badge: (color: string): React.CSSProperties => ({
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '12px',
    fontSize: '0.72rem',
    fontWeight: 600,
    background: `${color}20`,
    color: color,
    border: `1px solid ${color}40`,
    whiteSpace: 'nowrap',
  }),
};
