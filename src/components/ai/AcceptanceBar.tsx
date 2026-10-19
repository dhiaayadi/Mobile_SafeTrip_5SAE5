/**
 * AcceptanceBar.tsx
 * MODULE 3 — Barre de probabilité d'acceptation affichée dans NewBooking Step 3
 */
import React, { useEffect, useState } from 'react';
import { getAcceptanceProbability, type AcceptanceProbResponse } from '../../services/aiService';

interface Props {
  category: string;
  distanceKm?: number;
  isAvailable?: boolean;
  acceptanceRate?: number;
  cancellationRate?: number;
}

export const AcceptanceBar: React.FC<Props> = ({
  category,
  distanceKm = 5.0,
  isAvailable = true,
  acceptanceRate = 0.8,
  cancellationRate = 0.05,
}) => {
  const [result, setResult] = useState<AcceptanceProbResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAcceptanceProbability({
      category,
      distance_km: distanceKm,
      is_available: isAvailable,
      acceptance_rate: acceptanceRate,
      cancellation_rate: cancellationRate,
    })
      .then((r) => { if (!cancelled) { setResult(r); setLoading(false); } })
      .catch(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [category, distanceKm, isAvailable, acceptanceRate, cancellationRate]);

  if (loading) return (
    <div style={styles.container}>
      <div style={styles.label}>🤖 Analyse IA...</div>
    </div>
  );
  if (!result) return null;

  const pct = result.percentage;
  const color = result.recommendation_color;

  return (
    <div style={styles.container}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <span style={styles.label}>🤖 Probabilité d'acceptation</span>
        <span style={{ ...styles.pct, color }}>{pct}%</span>
      </div>
      <div style={styles.track}>
        <div style={{ ...styles.fill, width: `${pct}%`, background: color }} />
      </div>
      <div style={{ ...styles.rec, color }}>{result.recommendation}</div>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  container: {
    marginTop: '8px',
    padding: '6px 10px',
    background: '#F8FAFC',
    borderRadius: '8px',
    border: '1px solid #E2E8F0',
  },
  label: {
    fontSize: '0.72rem',
    color: '#64748B',
    fontWeight: 500,
  },
  pct: {
    fontSize: '0.82rem',
    fontWeight: 700,
  },
  track: {
    height: '6px',
    background: '#E2E8F0',
    borderRadius: '3px',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: '3px',
    transition: 'width 0.5s ease',
  },
  rec: {
    fontSize: '0.70rem',
    fontWeight: 600,
    marginTop: '3px',
  },
};
