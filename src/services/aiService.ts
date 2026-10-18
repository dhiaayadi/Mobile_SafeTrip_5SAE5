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

