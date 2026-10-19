import React, { useState, useEffect } from 'react';
import './BioAssistantModal.css';
import {
  generateProviderBio,
  compareBioProviders,
} from '../../services/aiService';
import type { BioData, ComparisonTableRow } from '../../services/aiService';

interface BioAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: {
    job?: string;
    experience?: string;
    specialties?: string[] | string;
    zone?: string;
    currentBio?: string;
  };
  onApplyBio?: (bio: string, headline?: string, tags?: string[]) => void;
}

export const BioAssistantModal: React.FC<BioAssistantModalProps> = ({
  isOpen,
  onClose,
  initialData,
  onApplyBio,
}) => {
  // Tabs
  const [activeTab, setActiveTab] = useState<'editor' | 'benchmark'>('editor');

  // Form Fields
  const [job, setJob] = useState<string>('Plombier Chauffagiste');
  const [experience, setExperience] = useState<string>('8 ans d\'expérience');
  const [specialties, setSpecialties] = useState<string>(
    'Recherche de fuite, Installation chauffe-eau, Dépannage sanitaire express'
  );
  const [zone, setZone] = useState<string>('Tunis et Banlieue Nord');
  const [tone, setTone] = useState<string>('professionnel et rassurant');
  const [selectedProvider, setSelectedProvider] = useState<'gemini' | 'claude' | 'template'>('gemini');

  // Generation State
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedData, setGeneratedData] = useState<BioData | null>(null);
  const [generationMetrics, setGenerationMetrics] = useState<{
    latency_ms: number;
    word_count: number;
    char_count: number;
    model: string;
  } | null>(null);

  // Editable fields for provider corrections before publishing
  const [editedHeadline, setEditedHeadline] = useState<string>('');
  const [editedBio, setEditedBio] = useState<string>('');
  const [copySuccess, setCopySuccess] = useState<boolean>(false);

  // Benchmark State
  const [benchmarkLoading, setBenchmarkLoading] = useState<boolean>(false);
  const [benchmarkRows, setBenchmarkRows] = useState<ComparisonTableRow[]>([]);
  const [justificationReasons, setJustificationReasons] = useState<string[]>([]);
  const [benchmarkVerdict, setBenchmarkVerdict] = useState<string>('');

  // Sync initialData when modal opens
  useEffect(() => {
    if (initialData) {
      if (initialData.job) setJob(initialData.job);
      if (initialData.experience) setExperience(initialData.experience);
      if (initialData.zone) setZone(initialData.zone);
      if (initialData.specialties) {
        if (Array.isArray(initialData.specialties)) {
          setSpecialties(initialData.specialties.join(', '));
        } else {
          setSpecialties(initialData.specialties);
        }
      }
      if (initialData.currentBio && !generatedData) {
        setEditedBio(initialData.currentBio);
      }
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  // Handle Bio Generation
  const handleGenerate = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const specsList = specialties
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await generateProviderBio({
        job,
        experience,
        specialties: specsList,
        zone,
        tone,
        provider: selectedProvider,
      });

      if (res && res.data) {
        setGeneratedData(res.data);
        setEditedHeadline(res.data.headline || '');
        setEditedBio(res.data.bio || '');
        if (res.metrics) {
          setGenerationMetrics({
            latency_ms: res.metrics.latency_ms,
            word_count: res.metrics.word_count,
            char_count: res.metrics.char_count,
            model: res.model || 'Gemini',
          });
        }
      } else {
        setErrorMsg('Aucune donnée reçue du service IA.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de la génération.');
    } finally {
      setLoading(false);
    }
  };

  // Handle Benchmark Run
  const handleRunBenchmark = async () => {
    setBenchmarkLoading(true);
    try {
      const specsList = specialties
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await compareBioProviders({
        job,
        experience,
        specialties: specsList,
        zone,
        tone,
      });

      if (res && res.comparison_table) {
        setBenchmarkRows(res.comparison_table);
        if (res.justification) {
          setJustificationReasons(res.justification.key_reasons || []);
          setBenchmarkVerdict(res.justification.verdict || '');
        }
      }
    } catch (err: any) {
      console.error('Erreur benchmark', err);
    } finally {
      setBenchmarkLoading(false);
    }
  };

  // Apply Bio to Profile
  const handleApply = () => {
    if (onApplyBio) {
      onApplyBio(editedBio, editedHeadline, generatedData?.suggested_tags);
    }
    onClose();
  };

  // Copy to Clipboard
  const handleCopy = () => {
    const fullText = `${editedHeadline}\n\n${editedBio}`;
    navigator.clipboard.writeText(fullText);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  return (
    <div className="hc-bio-overlay" onClick={onClose}>
      <div className="hc-bio-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="hc-bio-header">
          <div>
            <div className="hc-bio-header-title-row">
              <h2 className="hc-bio-title">✨ Module 1B — Assistant de bio de profil</h2>
              <span className="hc-bio-badge">Gemini AI</span>
              <span className="hc-bio-badge" style={{ background: 'rgba(255,255,255,0.15)' }}>JSON Strict</span>
            </div>
            <p className="hc-bio-subtitle">
              Rédigez une présentation valorisante et personnalisée à partir de vos informations clés.
            </p>
          </div>
          <button type="button" className="hc-bio-close-btn" onClick={onClose} title="Fermer">
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="hc-bio-tabs">
          <button
            type="button"
            className={`hc-bio-tab-btn ${activeTab === 'editor' ? 'active' : ''}`}
            onClick={() => setActiveTab('editor')}
          >
            ✏️ Assistant Rédaction
          </button>
          <button
            type="button"
            className={`hc-bio-tab-btn ${activeTab === 'benchmark' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('benchmark');
              if (benchmarkRows.length === 0) {
                handleRunBenchmark();
              }
            }}
          >
            📊 Comparateur Modèles (Gemini vs Claude vs Sans LLM)
          </button>
        </div>

        {/* Modal Body */}
        <div className="hc-bio-body">
          {activeTab === 'editor' ? (
            <div className="hc-bio-grid">
              {/* Form Column */}
              <div className="hc-bio-form-col">
                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>🔨</span> Métier / Profession :
                  </label>
                  <input
                    type="text"
                    className="hc-bio-input"
                    value={job}
                    onChange={(e) => setJob(e.target.value)}
                    placeholder="Ex: Plombier Chauffagiste, Électricien..."
                  />
                </div>

                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>⏳</span> Expérience :
                  </label>
                  <input
                    type="text"
                    className="hc-bio-input"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="Ex: 8 ans d'expérience, 15 ans de métier..."
                  />
                </div>

                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>⭐</span> Spécialités (séparées par des virgules) :
                  </label>
                  <input
                    type="text"
                    className="hc-bio-input"
                    value={specialties}
                    onChange={(e) => setSpecialties(e.target.value)}
                    placeholder="Ex: Recherche de fuite, Chauffe-eau, Rénovation..."
                  />
                  <span className="hc-bio-hints">Vos domaines d'intervention les plus demandés.</span>
                </div>

                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>📍</span> Zone d'intervention :
                  </label>
                  <input
                    type="text"
                    className="hc-bio-input"
                    value={zone}
                    onChange={(e) => setZone(e.target.value)}
                    placeholder="Ex: Tunis et Banlieue Nord, Paris & banlieue..."
                  />
                </div>

                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>🎭</span> Ton rédactionnel :
                  </label>
                  <select
                    className="hc-bio-select"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                  >
                    <option value="professionnel et rassurant">Professionnel et rassurant (Recommandé)</option>
                    <option value="chaleureux et accessible">Chaleureux et accessible</option>
                    <option value="dynamique et percutant">Dynamique et percutant</option>
                    <option value="concis et direct">Concis et direct</option>
                  </select>
                </div>

                <div className="hc-bio-field-group">
                  <label className="hc-bio-label">
                    <span>🤖</span> Fournisseur d'IA :
                  </label>
                  <div className="hc-bio-provider-pills">
                    <button
                      type="button"
                      className={`hc-bio-provider-pill ${selectedProvider === 'gemini' ? 'active' : ''}`}
                      onClick={() => setSelectedProvider('gemini')}
                    >
                      <span>✨</span>
                      <div>
                        <div>Gemini Flash</div>
                        <small style={{ color: '#059669', fontSize: '0.72rem' }}>Modèle retenu</small>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`hc-bio-provider-pill ${selectedProvider === 'claude' ? 'active' : ''}`}
                      onClick={() => setSelectedProvider('claude')}
                    >
                      <span>🧠</span>
                      <div>
                        <div>Claude Sonnet</div>
                        <small style={{ color: '#64748b', fontSize: '0.72rem' }}>AnthropicProvider</small>
                      </div>
                    </button>

                    <button
                      type="button"
                      className={`hc-bio-provider-pill ${selectedProvider === 'template' ? 'active' : ''}`}
                      onClick={() => setSelectedProvider('template')}
                      style={{ gridColumn: 'span 2' }}
                    >
                      <span>📝</span>
                      <div>
                        <div>Mode sans LLM (Gabarit fixe)</div>
                        <small style={{ color: '#64748b', fontSize: '0.72rem' }}>Phrases types standardisées</small>
                      </div>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  className="hc-bio-btn-generate"
                  onClick={handleGenerate}
                  disabled={loading || !job.trim()}
                >
                  {loading ? (
                    <>
                      <span className="hc-spinner">⏳</span>
                      <span>Génération de la bio en cours...</span>
                    </>
                  ) : (
                    <>
                      <span>✨</span>
                      <span>Générer avec {selectedProvider === 'gemini' ? 'Gemini' : selectedProvider === 'claude' ? 'Claude' : 'le Gabarit'}</span>
                    </>
                  )}
                </button>

                {errorMsg && (
                  <div style={{ color: '#dc2626', fontSize: '0.85rem', background: '#fee2e2', padding: '0.6rem', borderRadius: '8px' }}>
                    ⚠️ {errorMsg}
                  </div>
                )}
              </div>

              {/* Preview Column */}
              <div className="hc-bio-preview-col">
                {generatedData || editedBio ? (
                  <div className="hc-bio-preview-card">
                    <div className="hc-bio-preview-header">
                      <div className="hc-bio-preview-badge">
                        <span>✨</span>
                        <span>{generationMetrics?.model || 'Bio de profil'}</span>
                      </div>
                      {generationMetrics && (
                        <div className="hc-bio-meta-stats">
                          <span title="Temps de réponse du modèle">⚡ {generationMetrics.latency_ms} ms</span>
                          <span>•</span>
                          <span title="Nombre de mots">{generationMetrics.word_count} mots</span>
                        </div>
                      )}
                    </div>

                    {/* Headline Input (Editable) */}
                    <div className="hc-bio-field-group">
                      <label className="hc-bio-label" style={{ fontSize: '0.78rem' }}>
                        Titre professionnel (modifiable) :
                      </label>
                      <input
                        type="text"
                        className="hc-bio-headline-input"
                        value={editedHeadline}
                        onChange={(e) => setEditedHeadline(e.target.value)}
                        placeholder="Phrase d'accroche..."
                      />
                    </div>

                    {/* Bio Textarea (Editable) */}
                    <div className="hc-bio-field-group">
                      <label className="hc-bio-label" style={{ fontSize: '0.78rem', justifyContent: 'space-between' }}>
                        <span>Présentation détaillée (modifiable avant publication) :</span>
                        <span style={{ color: '#059669', fontWeight: 'normal' }}>✏️ Vous pouvez ajuster le texte</span>
                      </label>
                      <textarea
                        className="hc-bio-textarea hc-bio-text-editor"
                        value={editedBio}
                        onChange={(e) => setEditedBio(e.target.value)}
                        rows={7}
                      />
                    </div>

                    {/* Highlights */}
                    {generatedData?.highlights && generatedData.highlights.length > 0 && (
                      <div className="hc-bio-highlights-box">
                        <div className="hc-bio-highlights-title">Points forts extraits :</div>
                        <ul className="hc-bio-highlights-list">
                          {generatedData.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Suggested Tags */}
                    {generatedData?.suggested_tags && generatedData.suggested_tags.length > 0 && (
                      <div className="hc-bio-tags-row">
                        {generatedData.suggested_tags.map((t, i) => (
                          <span key={i} className="hc-bio-tag-chip">
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Call to action */}
                    {generatedData?.call_to_action && (
                      <div className="hc-bio-cta-box">
                        <span>💬</span>
                        <span>« {generatedData.call_to_action} »</span>
                      </div>
                    )}

                    {/* Action buttons */}
                    <div className="hc-bio-preview-actions">
                      <button
                        type="button"
                        className="hc-bio-btn-apply"
                        onClick={handleApply}
                      >
                        <span>✓</span>
                        <span>Appliquer à mon profil</span>
                      </button>
                      <button
                        type="button"
                        className="hc-bio-btn-copy"
                        onClick={handleCopy}
                      >
                        <span>{copySuccess ? '✓ Copié !' : '📋 Copier'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="hc-bio-empty-preview">
                    <span className="hc-bio-empty-icon">💡</span>
                    <h3 style={{ margin: 0, color: '#475569', fontSize: '1.1rem' }}>
                      Votre bio générée apparaîtra ici
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.85rem', maxWidth: '340px' }}>
                      Renseignez votre métier, vos spécialités et votre zone, puis cliquez sur <strong>Générer avec Gemini</strong> pour créer une présentation sur-mesure.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Benchmark Comparison Tab */
            <div className="hc-benchmark-container">
              <div className="hc-benchmark-top-bar">
                <div className="hc-benchmark-headline">
                  <h3>Comparaison des alternatives (Exigence du projet)</h3>
                  <p>
                    Évaluation comparative sur la pertinence, la longueur, la conformité JSON, la latence et le taux d'échec.
                  </p>
                </div>
                <button
                  type="button"
                  className="hc-benchmark-btn-run"
                  onClick={handleRunBenchmark}
                  disabled={benchmarkLoading}
                >
                  {benchmarkLoading ? '⚡ Mesure en cours...' : '🔄 Relancer le Benchmark'}
                </button>
              </div>

              {/* Table */}
              <div className="hc-benchmark-table-wrap">
                <table className="hc-benchmark-table">
                  <thead>
                    <tr>
                      <th>Modèle / Alternative</th>
                      <th>Pertinence (Qualité)</th>
                      <th>Longueur</th>
                      <th>Conformité JSON</th>
                      <th>Latence</th>
                      <th>Taux d'échec</th>
                    </tr>
                  </thead>
                  <tbody>
                    {benchmarkRows.length > 0 ? (
                      benchmarkRows.map((row) => (
                        <tr
                          key={row.provider_key}
                          className={row.is_selected ? 'selected-row' : ''}
                        >
                          <td>
                            <strong>{row.name}</strong>
                            {row.is_selected && (
                              <span className="hc-benchmark-badge-selected">Retenu ⭐</span>
                            )}
                            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.25rem' }}>
                              {row.pros[0]}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`hc-benchmark-score-chip ${
                                row.relevance_score >= 4.5
                                  ? 'hc-score-high'
                                  : row.relevance_score >= 3.5
                                  ? 'hc-score-med'
                                  : 'hc-score-low'
                              }`}
                            >
                              {row.relevance}
                            </span>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.35rem' }}>
                              {row.relevance_comment}
                            </div>
                          </td>
                          <td>
                            <strong>{row.length_words} mots</strong>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {row.length_chars} caractères
                            </div>
                          </td>
                          <td>
                            <span style={{ color: '#059669', fontWeight: 600 }}>
                              {row.json_conformity}
                            </span>
                          </td>
                          <td>
                            <strong>{row.latency_ms} ms</strong>
                            <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                              {row.latency_ms < 1000 ? '⚡ Ultra-rapide' : '⏱ Standard'}
                            </div>
                          </td>
                          <td>
                            <span style={{ fontWeight: 600, color: row.failure_rate_pct < 1 ? '#059669' : '#d97706' }}>
                              {row.failure_rate_pct}%
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '2rem' }}>
                          Chargement des métriques comparatives...
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Justification Card */}
              <div className="hc-justification-card">
                <h4 className="hc-justification-title">
                  <span>💡</span>
                  <span>Justification du choix de Gemini en production :</span>
                </h4>
                <ul className="hc-justification-list">
                  {justificationReasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>

                <div className="hc-justification-verdict">
                  <strong>Conclusion de l'implémentation :</strong> {benchmarkVerdict || 'Gemini Flash confirme sa supériorité avec une excellente qualité rédactionnelle française, une latence faible et une contrainte JSON native sans faille.'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
