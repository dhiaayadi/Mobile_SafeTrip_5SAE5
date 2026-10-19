/**
 * aiService.ts
 * Client pour le microservice Python Flask (port 8001)
 * Module 1 — Risque prestataire
 * Module 3 — Probabilité d'acceptation
 */

const AI_BASE_URL = 'http://localhost:8001/api/ai';

// ─── Types ──────────────────────────────────────────────────────────────────

export interface RiskScoreRequest {
  cancellation_rate: number;   // 0-1
  delay_count: number;
  avg_rating: number;          // 0-5
  dispute_count: number;
  completed_jobs: number;
}

export interface RiskScoreResponse {
  risk_level: 'faible' | 'moyen' | 'élevé';
  risk_score: number;
  confidence: number;
  color: string;
  icon: string;
  probabilities: {
    faible: number;
    moyen: number;
    élevé: number;
  };
}

export interface AcceptanceProbRequest {
  category: string;
  distance_km: number;
  is_available: boolean;
  acceptance_rate: number;   // 0-1
  cancellation_rate: number; // 0-1
}

export interface AcceptanceProbResponse {
  acceptance_probability: number;
  percentage: number;
  recommendation: string;
  recommendation_color: string;
  rank_score: number;
}

export interface RankedProvider {
  id: string;
  acceptance_probability: number;
  percentage: number;
  [key: string]: unknown;
}

// ─── Fonctions API ──────────────────────────────────────────────────────────

/**
 * MODULE 1 — Calcule le niveau de risque d'un prestataire
 */
export async function getRiskScore(data: RiskScoreRequest): Promise<RiskScoreResponse> {
  const res = await fetch(`${AI_BASE_URL}/risk-score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Erreur service IA');
  return res.json();
}

/**
 * MODULE 3 — Calcule la probabilité qu'un prestataire accepte une demande
 */
export async function getAcceptanceProbability(
  data: AcceptanceProbRequest
): Promise<AcceptanceProbResponse> {
  const res = await fetch(`${AI_BASE_URL}/acceptance-probability`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error('Erreur service IA');
  return res.json();
}

/**
 * MODULE 3 — Classe une liste de prestataires par score d'acceptation
 */
export async function rankProviders(
  providers: Record<string, unknown>[],
  category: string
): Promise<RankedProvider[]> {
  const res = await fetch(`${AI_BASE_URL}/rank-providers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ providers, category }),
  });
  if (!res.ok) throw new Error('Erreur service IA');
  const json = await res.json();
  return json.ranked_providers;
}

/**
 * Vérifie si le service IA est disponible
 */
export async function checkAIHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${AI_BASE_URL}/health`, { signal: AbortSignal.timeout(2000) });
    const data = await res.json();
    return data.status === 'ok';
  } catch {
    return false;
  }
}

// ─── GEMINI API (Option A — Google AI Studio) ───────────────────────────────

export interface GeminiIntent {
  category: string;
  urgency: 'urgent' | 'high' | 'normal';
  time_slot: string;
  day_offset: number;
  summary: string;
}

export interface SmartSearchResponse {
  intent: GeminiIntent;
  ai_model: string;
  total_matched: number;
  ranked_providers: Array<{
    id: string;
    name: string;
    specialty?: string;
    rating?: number;
    hourlyRate?: number;
    acceptance_probability: number;
    percentage: number;
    recommendation: string;
    recommendation_color: string;
    [key: string]: unknown;
  }>;
}

/**
 * GEMINI API — Analyse en langage naturel de la recherche client (sans données perso)
 */
export async function parseGeminiIntent(prompt: string): Promise<GeminiIntent> {
  const res = await fetch(`${AI_BASE_URL}/gemini-intent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  if (!res.ok) throw new Error('Erreur Gemini API');
  const json = await res.json();
  return json.intent;
}

/**
 * Pipeline Hybride : Gemini NLU + Recherche Spring Boot + Classement XGBoost
 */
export async function executeSmartSearch(
  prompt: string,
  providers?: unknown[]
): Promise<SmartSearchResponse> {
  const res = await fetch(`${AI_BASE_URL}/smart-search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, providers: providers || [] }),
  });
  if (!res.ok) throw new Error('Erreur Smart Search IA');
  return res.json();
}

// ─── MODULE 1B — ASSISTANT DE BIO DE PROFIL (Gemini / Claude / Sans LLM) ─────

export interface BioGenerateRequest {
  job: string;
  experience: string;
  specialties: string[] | string;
  zone: string;
  tone?: string;
  provider?: 'gemini' | 'claude' | 'template';
}

export interface BioData {
  headline: string;
  bio: string;
  highlights: string[];
  suggested_tags: string[];
  call_to_action: string;
}

export interface BioGenerateResponse {
  success: boolean;
  provider: string;
  model: string;
  data: BioData;
  metrics?: {
    latency_ms: number;
    word_count: number;
    char_count: number;
    json_conformity: boolean;
    relevance_score: number;
  };
  warning?: string;
  error?: string;
}

export interface ComparisonTableRow {
  provider_key: string;
  name: string;
  is_selected: boolean;
  relevance: string;
  relevance_score: number;
  relevance_comment: string;
  length_words: number;
  length_chars: number;
  json_conformity: string;
  json_conformity_pct: number;
  latency_ms: number;
  failure_rate_pct: number;
  pros: string[];
  cons: string[];
  sample_headline: string;
  sample_bio: string;
  highlights: string[];
}

export interface BioCompareResponse {
  success: boolean;
  input_profile: {
    job: string;
    experience: string;
    specialties: string[];
    zone: string;
    tone: string;
  };
  providers: {
    gemini: BioGenerateResponse;
    claude: BioGenerateResponse;
    template: BioGenerateResponse;
  };
  comparison_table: ComparisonTableRow[];
  justification: {
    selected_model: string;
    key_reasons: string[];
    verdict: string;
  };
}

/**
 * MODULE 1B — Génère une présentation de profil assistée par Gemini
 */
export async function generateProviderBio(
  params: BioGenerateRequest
): Promise<BioGenerateResponse> {
  const res = await fetch(`${AI_BASE_URL}/bio/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || 'Erreur lors de la génération de bio');
  }
  return res.json();
}

/**
 * MODULE 1B — Benchmark comparatif (Gemini vs Claude vs Sans LLM)
 */
export async function compareBioProviders(
  params: Partial<BioGenerateRequest>
): Promise<BioCompareResponse> {
  const res = await fetch(`${AI_BASE_URL}/bio/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(errorText || 'Erreur lors de la comparaison des modèles');
  }
  return res.json();
}

