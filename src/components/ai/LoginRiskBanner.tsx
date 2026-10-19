// Créer le fichier : src/components/ai/LoginRiskBanner.tsx
import React, { useEffect, useState } from 'react';

interface LoginRisk {
  riskScore: number;
  level: string;
  reasons?: string[];
}

const read = (): LoginRisk | null => {
  try {
    const raw = sessionStorage.getItem('homecare_login_risk');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const LoginRiskBanner: React.FC = () => {
  const [risk, setRisk] = useState<LoginRisk | null>(read);

  useEffect(() => {
    const onRisk = () => setRisk(read());
    window.addEventListener('homecare-login-risk', onRisk);
    return () => window.removeEventListener('homecare-login-risk', onRisk);
  }, []);

  if (!risk || risk.level !== 'medium') return null;

  const close = () => {
    try { sessionStorage.removeItem('homecare_login_risk'); } catch {}
    setRisk(null);
  };

  return (
    <div
      role="alert"
      style={{
        position: 'fixed', top: 16, left: '50%', transform: 'translateX(-50%)',
        zIndex: 9999, maxWidth: 520, width: 'calc(100% - 32px)',
        background: '#FFFBEB', border: '1px solid #F59E0B', color: '#92400E',
        borderRadius: 12, padding: '12px 16px', boxShadow: '0 8px 24px rgba(0,0,0,.15)',
      }}
    >
      <strong>⚠️ Connexion inhabituelle détectée (risque {risk.riskScore}/100)</strong>
      {risk.reasons && risk.reasons.length > 0 && (
        <ul style={{ margin: '6px 0 0 18px', padding: 0, fontSize: 14 }}>
          {risk.reasons.map((r) => <li key={r}>{r}</li>)}
        </ul>
      )}
      <div style={{ fontSize: 13, marginTop: 6 }}>
        Si ce n'était pas vous, changez votre mot de passe depuis votre profil.
      </div>
      <button
        onClick={close}
        style={{ marginTop: 8, border: 0, background: '#F59E0B', color: '#fff',
                 borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}
      >
        C'était bien moi
      </button>
    </div>
  );
};
