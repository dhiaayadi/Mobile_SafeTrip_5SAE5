/**
 * GeminiSmartSearch.tsx
 * Assistant de recherche en langage naturel propulsé par Google Gemini API (Google AI Studio)
 * Connecté au pipeline Spring Boot & XGBoost
 */
import React, { useState } from 'react';
import { parseGeminiIntent, type GeminiIntent } from '../../services/aiService';

interface Props {
  onApplyIntent: (intent: GeminiIntent) => void;
}

export const GeminiSmartSearch: React.FC<Props> = ({ onApplyIntent }) => {
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [lastIntent, setLastIntent] = useState<GeminiIntent | null>(null);

  const quickExamples = [
    '🔧 Je cherche un plombier demain matin pour une fuite urgente',
    '⚡ Panne de courant, besoin d\'un électricien aujourd\'hui',
    '❄️ Entretien climatiseur prévu ce week-end',
    '🧹 Ménage et nettoyage complet après déménagement'
  ];

  const handleSearch = async (textToSearch?: string) => {
    const q = textToSearch || prompt;
    if (!q.trim()) return;

    setLoading(true);
    setError('');
    setLastIntent(null);

    try {
      const intent = await parseGeminiIntent(q.trim());
      setLastIntent(intent);
      onApplyIntent(intent);
    } catch (err) {
      console.error('Erreur Gemini:', err);
      setError('Impossible de joindre le modèle Gemini. Veuillez réessayer.');
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyBadge = (u: string) => {
    switch (u) {
      case 'urgent':
        return <span style={{ ...badgeStyle, background: '#FEE2E2', color: '#DC2626' }}>🔴 Urgence Haute</span>;
      case 'high':
        return <span style={{ ...badgeStyle, background: '#FEF3C7', color: '#D97706' }}>🟡 Prioritaire</span>;
      default:
        return <span style={{ ...badgeStyle, background: '#E0F2FE', color: '#0284C7' }}>🟢 Standard</span>;
    }
  };

  return (
    <div style={containerStyle}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '1.4rem' }}>✨</span>
          <div>
            <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#1E293B' }}>
              Assistant IA de Recherche — Google Gemini
            </h3>
            <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
              Exprimez votre besoin en français, Gemini comprend l'intention et pré-sélectionne le meilleur artisan
            </span>
          </div>
        </div>
        <span style={{ fontSize: '0.72rem', background: '#F1F5F9', padding: '3px 8px', borderRadius: '12px', color: '#475569', fontWeight: 600 }}>
          Google AI Studio
        </span>
      </div>

      {/* Input box */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '1rem' }}>
            💬
          </span>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Ex: Je cherche un plombier demain matin pour une fuite d'eau urgente..."
            style={inputStyle}
          />
        </div>
        <button
          type="button"
          onClick={() => handleSearch()}
          disabled={loading || !prompt.trim()}
          style={loading ? { ...btnStyle, opacity: 0.6 } : btnStyle}
        >
          {loading ? 'Analyse Gemini...' : 'Rechercher ✨'}
        </button>
      </div>

      {/* Quick Example Chips */}
      <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.75rem', color: '#64748B', alignSelf: 'center', marginRight: '4px' }}>
          Exemples rapides :
        </span>
        {quickExamples.map((ex, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setPrompt(ex.replace(/^[^\s]+\s/, ''));
              handleSearch(ex.replace(/^[^\s]+\s/, ''));
            }}
            style={chipStyle}
          >
            {ex}
          </button>
        ))}
      </div>

      {/* Error message */}
      {error && (
        <div style={{ marginTop: '10px', color: '#DC2626', fontSize: '0.82rem' }}>
          ⚠️ {error}
        </div>
      )}

      {/* Gemini Result Confirmation Box */}
      {lastIntent && (
        <div style={resultBoxStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#166534' }}>
              🧠 Intention comprise par Gemini avec succès :
            </span>
            <span style={{ fontSize: '0.70rem', color: '#16A34A', fontWeight: 600 }}>
              🔒 RGPD : Zéro donnée personnelle transmise
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', fontSize: '0.8rem' }}>
            <div style={itemBoxStyle}>
              <span style={labelStyle}>Métier détecté</span>
              <strong style={{ color: '#0F172A', textTransform: 'capitalize' }}>
                🔧 {lastIntent.category}
              </strong>
            </div>

            <div style={itemBoxStyle}>
              <span style={labelStyle}>Niveau d'urgence</span>
              {getUrgencyBadge(lastIntent.urgency)}
            </div>

            <div style={itemBoxStyle}>
              <span style={labelStyle}>Délai souhaité</span>
              <strong style={{ color: '#0F172A' }}>
                📅 {lastIntent.day_offset === 0 ? "Aujourd'hui" : (lastIntent.day_offset === 1 ? "Demain" : `Dans ${lastIntent.day_offset} jours`)}
              </strong>
            </div>

            <div style={itemBoxStyle}>
              <span style={labelStyle}>Créneau horaire</span>
              <strong style={{ color: '#0F172A' }}>
                ⏰ {lastIntent.time_slot === 'slot-1' ? '08h - 10h' : (lastIntent.time_slot === 'slot-2' ? '10h - 12h' : (lastIntent.time_slot === 'slot-3' ? '14h - 16h' : '16h - 18h'))}
              </strong>
            </div>
          </div>

          {lastIntent.summary && (
            <div style={{ marginTop: '8px', fontSize: '0.78rem', color: '#475569' }}>
              <strong>Résumé extrait :</strong> « {lastIntent.summary} »
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const containerStyle: React.CSSProperties = {
  background: 'linear-gradient(135deg, #F0FDF4 0%, #EFF6FF 100%)',
  border: '1.5px solid #BFDBFE',
  borderRadius: '14px',
  padding: '16px',
  marginBottom: '24px',
  boxShadow: '0 2px 8px rgba(59, 130, 246, 0.08)',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 14px 10px 38px',
  borderRadius: '10px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  fontSize: '0.9rem',
  color: '#1E293B',
  outline: 'none',
  boxSizing: 'border-box',
};

const btnStyle: React.CSSProperties = {
  padding: '10px 18px',
  background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
  color: '#FFFFFF',
  border: 'none',
  borderRadius: '10px',
  fontWeight: 700,
  fontSize: '0.88rem',
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  boxShadow: '0 2px 4px rgba(37, 99, 235, 0.2)',
};

const chipStyle: React.CSSProperties = {
  padding: '4px 10px',
  borderRadius: '14px',
  border: '1px solid #CBD5E1',
  background: '#FFFFFF',
  color: '#334155',
  fontSize: '0.73rem',
  cursor: 'pointer',
  transition: 'all 0.15s ease',
};

const resultBoxStyle: React.CSSProperties = {
  marginTop: '12px',
  padding: '12px',
  background: '#FFFFFF',
  borderRadius: '10px',
  border: '1px solid #86EFAC',
};

const itemBoxStyle: React.CSSProperties = {
  padding: '6px 8px',
  background: '#F8FAFC',
  borderRadius: '6px',
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
};

const labelStyle: React.CSSProperties = {
  fontSize: '0.70rem',
  color: '#64748B',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '2px 6px',
  borderRadius: '6px',
  fontSize: '0.72rem',
  fontWeight: 700,
  width: 'fit-content',
};
