import React, { useState } from 'react';
import type { ChatCopilotResult } from '../../services/chatCopilotService';
import './ChatCopilotBar.css';

interface ChatCopilotBarProps {
  copilot: ChatCopilotResult | null;
  loading: boolean;
  onRefresh: () => void;
  onSelectReply?: (replyText: string) => void;
}

export const ChatCopilotBar: React.FC<ChatCopilotBarProps> = ({
  copilot,
  loading,
  onRefresh,
  onSelectReply: _onSelectReply,
}) => {
  const [showDrawer, setShowDrawer] = useState(false);

  if (!copilot) {
    return (
      <div className="copilot-container">
        <div className="copilot-header-row">
          <div className="copilot-brand">
            <span className="copilot-sparkle">✨ Copilot IA</span>
            <span
              className="copilot-sentiment-badge"
              style={{ color: '#3B82F6', borderColor: '#3B82F6' }}
            >
              <span>💬</span>
              <span>{loading ? "Analyse Gemini en cours..." : "Assistant de médiation prêt"}</span>
            </span>
          </div>
          <div className="copilot-actions">
            <button
              type="button"
              className="btn-copilot-summary"
              onClick={onRefresh}
              disabled={loading}
              title="Lancer l'analyse Copilot IA"
            >
              {loading ? 'Analyse Gemini... ⏳' : '⚡ Activer Copilot IA'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { sentiment, summary, modelUsed, latencyMs } = copilot;

  const urgencyStyles: Record<string, { bg: string; color: string }> = {
    FAIBLE: { bg: '#DCFCE7', color: '#166534' },
    MOYENNE: { bg: '#E0E7FF', color: '#3730A3' },
    ELEVEE: { bg: '#FEF3C7', color: '#92400E' },
    URGENTE: { bg: '#FEE2E2', color: '#991B1B' },
  };
  const uStyle = urgencyStyles[summary.urgencyLevel] || urgencyStyles.FAIBLE;

  return (
    <div className="copilot-container">
      {/* Top Bar Controls */}
      <div className="copilot-header-row">
        <div className="copilot-brand">
          <span className="copilot-sparkle">
            ✨ Copilot IA
          </span>
          <span
            className="copilot-sentiment-badge"
            style={{ color: sentiment.color, borderColor: sentiment.color }}
            title={sentiment.mediationAdvice}
            onClick={() => setShowDrawer(!showDrawer)}
          >
            <span>{sentiment.icon}</span>
            <span>{sentiment.label} ({sentiment.score}/100)</span>
          </span>
        </div>

        <div className="copilot-actions">
          <button
            type="button"
            className="btn-copilot-summary"
            onClick={() => setShowDrawer(!showDrawer)}
          >
            {showDrawer ? 'Masquer synthèse ▲' : '⚡ Résumé Express ▼'}
          </button>
          <button
            type="button"
            className={`btn-copilot-refresh ${loading ? 'loading' : ''}`}
            onClick={onRefresh}
            title="Rafraîchir l'analyse Copilot IA"
            disabled={loading}
          >
            🔄
          </button>
        </div>
      </div>

      {/* Expandable Summary Drawer */}
      {showDrawer && (
        <div className="copilot-summary-drawer">
          <div className="summary-headline">
            <span>📌 {summary.statusHeadline}</span>
            <span
              className="summary-urgency-tag"
              style={{ background: uStyle.bg, color: uStyle.color }}
            >
              Urgence: {summary.urgencyLevel}
            </span>
          </div>

          <ul className="summary-points-list">
            {summary.keyPoints.map((pt, i) => (
              <li key={i}>{pt}</li>
            ))}
          </ul>

          <div className="summary-action-box">
            <strong>Prochaine action recommandée :</strong> {summary.actionRequired}
          </div>

          <div className="summary-mediation-box">
            <strong>💡 Conseil relationnel :</strong> {sentiment.mediationAdvice}
          </div>

          <div className="summary-footer">
            <span>Moteur : <strong>{modelUsed}</strong></span>
            <span>Temps de réponse : {latencyMs} ms</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const SmartRepliesBar: React.FC<{
  replies: string[];
  onSelectReply: (replyText: string) => void;
}> = ({ replies, onSelectReply }) => {
  if (!replies || replies.length === 0) return null;

  return (
    <div className="smart-replies-bar">
      <span className="smart-replies-label">✨ Suggestions IA :</span>
      {replies.map((reply, idx) => (
        <button
          key={idx}
          type="button"
          className="smart-reply-pill"
          onClick={() => onSelectReply(reply)}
        >
          {reply}
        </button>
      ))}
    </div>
  );
};
