"""
Flask AI Microservice — HomeCare
Port : 8001

Endpoints :
  POST /api/ai/risk-score           → Module 1 (risque prestataire)
  POST /api/ai/acceptance-probability → Module 3 (probabilité acceptation)
  GET  /api/ai/health               → Santé du service
"""
import os, sys, re, json
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from dotenv import load_dotenv
load_dotenv()

import requests
import joblib
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:3000"])

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

# ── Chargement des modèles ──────────────────────────────────────────────────
MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
risk_model       = None
acceptance_model = None
login_model      = None

def load_models():
    global risk_model, acceptance_model, login_model
    risk_path = os.path.join(MODELS_DIR, 'risk_model.pkl')
    acc_path  = os.path.join(MODELS_DIR, 'acceptance_model.pkl')
    login_path = os.path.join(MODELS_DIR, 'login_anomaly.pkl')

    if os.path.exists(risk_path):
        risk_model = joblib.load(risk_path)
        print("[OK] risk_model chargé")
    else:
        print("[WARN] risk_model.pkl introuvable — lancez train.py d'abord")

    if os.path.exists(acc_path):
        acceptance_model = joblib.load(acc_path)
        print("[OK] acceptance_model chargé")
    else:
        print("[WARN] acceptance_model.pkl introuvable — lancez train.py d'abord")

    if os.path.exists(login_path):
        login_model = joblib.load(login_path)
        print("[OK] login_anomaly chargé")
    else:
        print("[WARN] login_anomaly.pkl introuvable — lancez train_login_risk.py")

# ── Helpers ─────────────────────────────────────────────────────────────────
CATEGORY_MAP = {
    'plomberie': 0, 'electricite': 1, 'électricité': 1,
    'climatisation': 2, 'peinture': 3, 'menuiserie': 4,
    'serrurerie': 5, 'nettoyage': 6, 'electromenager': 7, 'électroménager': 7
}
RISK_LABELS = {0: 'faible', 1: 'moyen', 2: 'élevé'}
RISK_COLORS = {0: '#22C55E', 1: '#F59E0B', 2: '#EF4444'}
RISK_ICONS  = {0: '🟢', 1: '🟡', 2: '🔴'}

# ── Endpoint santé ──────────────────────────────────────────────────────────
@app.route('/api/ai/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'risk_model_loaded':       risk_model is not None,
        'acceptance_model_loaded': acceptance_model is not None
    })

# ── MODULE 1 — Risque prestataire ───────────────────────────────────────────
@app.route('/api/ai/risk-score', methods=['POST'])
def risk_score():
    if risk_model is None:
        return jsonify({'error': 'Modèle non chargé'}), 503

    data = request.get_json(force=True)
    try:
        features = np.array([[
            float(data.get('cancellation_rate', 0.1)),
            float(data.get('delay_count', 0)),
            float(data.get('avg_rating', 4.5)),
            float(data.get('dispute_count', 0)),
            float(data.get('completed_jobs', 50))
        ]])

        pred_class = int(risk_model.predict(features)[0])
        pred_proba = risk_model.predict_proba(features)[0]
        confidence = float(pred_proba[pred_class])

        return jsonify({
            'risk_level':  RISK_LABELS[pred_class],
            'risk_score':  round(float(pred_proba[2]), 3),   # proba classe "élevé"
            'confidence':  round(confidence, 3),
            'color':       RISK_COLORS[pred_class],
            'icon':        RISK_ICONS[pred_class],
            'probabilities': {
                'faible': round(float(pred_proba[0]), 3),
                'moyen':  round(float(pred_proba[1]), 3),
                'élevé':  round(float(pred_proba[2]), 3)
            }
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# ── MODULE 3 — Probabilité d'acceptation ────────────────────────────────────
@app.route('/api/ai/acceptance-probability', methods=['POST'])
def acceptance_probability():
    if acceptance_model is None:
        return jsonify({'error': 'Modèle non chargé'}), 503

    data = request.get_json(force=True)
    try:
        category_str = str(data.get('category', 'plomberie')).lower()
        category_id  = CATEGORY_MAP.get(category_str, 0)

        features = np.array([[
            float(category_id),
            float(data.get('distance_km', 5.0)),
            float(1 if data.get('is_available', True) else 0),
            float(data.get('acceptance_rate', 0.8)),
            float(data.get('cancellation_rate', 0.05))
        ]])

        proba = float(acceptance_model.predict_proba(features)[0][1])

        # Recommandation textuelle
        if proba >= 0.80:
            recommendation = "Excellent choix ✨"
            rec_color = "#22C55E"
        elif proba >= 0.60:
            recommendation = "Bon choix 👍"
            rec_color = "#3B82F6"
        elif proba >= 0.40:
            recommendation = "Disponibilité incertaine ⚠️"
            rec_color = "#F59E0B"
        else:
            recommendation = "Risque de refus 🔄"
            rec_color = "#EF4444"

        return jsonify({
            'acceptance_probability': round(proba, 3),
            'percentage':             round(proba * 100, 1),
            'recommendation':         recommendation,
            'recommendation_color':   rec_color,
            'rank_score':             round(proba, 3)
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 400

# ── Batch — score pour une liste de prestataires ────────────────────────────
@app.route('/api/ai/rank-providers', methods=['POST'])
def rank_providers():
    """Reçoit une liste de prestataires et retourne leurs scores triés."""
    if acceptance_model is None:
        return jsonify({'error': 'Modèle non chargé'}), 503

    data = request.get_json(force=True)
    providers = data.get('providers', [])
    category  = str(data.get('category', 'plomberie')).lower()
    category_id = CATEGORY_MAP.get(category, 0)

    results = []
    for p in providers:
        try:
            features = np.array([[
                float(category_id),
                float(p.get('distance_km', 5.0)),
                float(1 if p.get('is_available', True) else 0),
                float(p.get('acceptance_rate', 0.8)),
                float(p.get('cancellation_rate', 0.05))
            ]])
            proba = float(acceptance_model.predict_proba(features)[0][1])
            results.append({**p, 'acceptance_probability': round(proba, 3),
                            'percentage': round(proba * 100, 1)})
        except:
            results.append({**p, 'acceptance_probability': 0.5, 'percentage': 50.0})

    results.sort(key=lambda x: x['acceptance_probability'], reverse=True)
    return jsonify({'ranked_providers': results})

# ── GEMINI API — Compréhension en Langage Naturel (NLU) ─────────────────────
def sanitize_privacy(text: str) -> str:
    """RGPD: Masque les données personnelles éventuelles avant tout appel externe."""
    text = re.sub(r'[\w\.-]+@[\w\.-]+\.\w+', '[EMAIL]', text)
    text = re.sub(r'(?:\+?\d{1,3}[- ]?)?\(?\d{2,4}\)?[- ]?\d{2,4}[- ]?\d{2,4}', '[TEL]', text)
    return text.strip()

def call_gemini_nlu(prompt: str) -> dict:
    clean_prompt = sanitize_privacy(prompt)
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        # Fallback local basique
        return fallback_intent_extraction(clean_prompt)

    system_instruction = (
        "Tu es l'assistant intelligent de l'application HomeCare (services et dépannage à domicile). "
        "Analyse la recherche en langage naturel du client pour extraire l'intention sous format JSON strict avec les clés: "
        "category ('plomberie', 'electricite', 'climatisation', 'peinture', 'menuiserie', 'serrurerie', 'nettoyage', 'electromenager'), "
        "urgency ('urgent', 'high', 'normal'), "
        "time_slot ('slot-1' pour matin 8-10h, 'slot-2' pour matin 10-12h, 'slot-3' pour aprem 14-16h, 'slot-4' pour soir 16-18h), "
        "day_offset (nombre entier: 0 pour aujourd'hui, 1 pour demain, 2 pour apres-demain, etc.), "
        "summary (court resume clair en francais du besoin)."
    )

    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={api_key}"
        payload = {
            "contents": [{"parts": [{"text": f"{system_instruction}\n\nDemande utilisateur: {clean_prompt}"}]}],
            "generationConfig": {"responseMimeType": "application/json"}
        }
        resp = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=8)
        if resp.status_code == 200:
            raw = resp.json()['candidates'][0]['content']['parts'][0]['text']
            return json.loads(raw)
        else:
            print(f"[GEMINI API ERROR {resp.status_code}] {resp.text[:150]}")
            return fallback_intent_extraction(clean_prompt)
    except Exception as err:
        print(f"[GEMINI EXCEPTION] {err}")
        return fallback_intent_extraction(clean_prompt)

def fallback_intent_extraction(prompt: str) -> dict:
    p = prompt.lower()
    cat = 'plomberie'
    for k in CATEGORY_MAP.keys():
        if k in p:
            cat = k
            break
    urg = 'urgent' if any(w in p for w in ['urgent', 'fuite', 'panne', 'bloqué', 'vite', 'immédiat']) else ('high' if 'demain' in p else 'normal')
    slot = 'slot-2' if any(w in p for w in ['matin', 'matinée']) else ('slot-3' if 'après-midi' in p else ('slot-4' if 'soir' in p else 'slot-2'))
    day = 1 if 'demain' in p else (0 if "aujourd'hui" in p else 1)

    return {
        "category": cat,
        "urgency": urg,
        "time_slot": slot,
        "day_offset": day,
        "summary": prompt[:60]
    }

@app.route('/api/ai/gemini-intent', methods=['POST'])
def gemini_intent():
    data = request.get_json(force=True)
    prompt = str(data.get('prompt', '')).strip()
    if not prompt:
        return jsonify({'error': 'Prompt vide'}), 400

    intent = call_gemini_nlu(prompt)
    return jsonify({'intent': intent, 'provider': 'Google Gemini (gemini-3.8-flash)'})

# ── End-to-End Smart Search : Gemini (NLU) + Spring Boot + XGBoost ──────────
@app.route('/api/ai/smart-search', methods=['POST'])
def smart_search():
    """
    1. Gemini extrait l'intention du texte client
    2. Filtrage des prestataires par catégorie
    3. XGBoost calcule la probabilité d'acceptation & le risque
    4. Retourne les prestataires classés par pertinence
    """
    data = request.get_json(force=True)
    prompt = str(data.get('prompt', '')).strip()
    if not prompt:
        return jsonify({'error': 'Prompt requis'}), 400

    # Étape 1 : Gemini NLU
    intent = call_gemini_nlu(prompt)
    category = intent.get('category', 'plomberie')
    category_id = CATEGORY_MAP.get(category.lower(), 0)

    # Étape 2 : Récupérer les prestataires
    providers = data.get('providers', [])
    if not providers:
        try:
            # Appel Spring Boot backend
            resp = requests.get('http://localhost:5000/api/providers', timeout=3)
            if resp.status_code == 200:
                providers = resp.json().get('providers', [])
        except Exception:
            pass

    # Filtrer par catégorie
    matched = []
    cat_lower = category.lower()
    for p in providers:
        spec = str(p.get('specialty', '')).lower()
        title = str(p.get('title', '')).lower()
        specs = [str(s).lower() for s in p.get('specialties', [])]
        if cat_lower[:4] in spec or cat_lower[:4] in title or any(cat_lower[:4] in s for s in specs):
            matched.append(p)

    # Si aucun match direct, prendre tous les prestataires
    if not matched:
        matched = providers

    # Étape 3 : Classement via XGBoost
    ranked = []
    for p in matched:
        # Score d'acceptation (XGBoost)
        proba = 0.85
        if acceptance_model is not None:
            try:
                features = np.array([[
                    float(category_id),
                    float(p.get('distance_km', 5.0)),
                    float(1 if p.get('is_available', True) else 0),
                    float(p.get('acceptance_rate', 0.85)),
                    float(p.get('cancellation_rate', 0.04))
                ]])
                proba = float(acceptance_model.predict_proba(features)[0][1])
            except Exception:
                proba = 0.85

        # Recommandation textuelle
        if proba >= 0.80:
            rec = "Excellent choix ✨"
            rec_color = "#22C55E"
        elif proba >= 0.60:
            rec = "Bon choix 👍"
            rec_color = "#3B82F6"
        else:
            rec = "Disponibilité incertaine ⚠️"
            rec_color = "#F59E0B"

        ranked.append({
            **p,
            'acceptance_probability': round(proba, 3),
            'percentage': round(proba * 100, 1),
            'recommendation': rec,
            'recommendation_color': rec_color
        })

    # Trier par probabilité décroissante
    ranked.sort(key=lambda x: x.get('acceptance_probability', 0), reverse=True)

    return jsonify({
        'intent': intent,
        'ai_model': 'Google Gemini 3.8 Flash + XGBoost',
        'total_matched': len(ranked),
        'ranked_providers': ranked
    })


def _clamp(value, low, high, default):
    try:
        return max(low, min(high, float(value)))
    except (TypeError, ValueError):
        return default


@app.route('/api/ai/login-risk', methods=['POST'])
def login_risk():
    """Score de risque d'une connexion (0 = normal, 100 = très suspect)."""
    if login_model is None:
        return jsonify({'error': 'Modèle login_anomaly non chargé'}), 503

    d = request.get_json(force=True, silent=True) or {}

    # Validation des entrées (ne jamais faire confiance au client)
    hour   = int(_clamp(d.get('hour'), 0, 23, 12))
    failed = int(_clamp(d.get('failedAttempts'), 0, 50, 0))
    new_ip = 1 if d.get('newIp') else 0
    new_dv = 1 if d.get('newDevice') else 0
    gap    = _clamp(d.get('hoursSinceLastLogin'), 0, 720, 24)

    x = np.array([[hour, min(failed, 6), new_ip, new_dv, gap]])
    raw = float(login_model.decision_function(x)[0])      # négatif = anormal
    risk = int(round(min(100, max(0, (0.15 - raw) / 0.30 * 100))))

    # Règle métier en plus du modèle : force brute probable
    if failed >= 5:
        risk = max(risk, 90)

    level = 'high' if risk >= 70 else 'medium' if risk >= 40 else 'low'

    # Explicabilité : on dit POURQUOI (important pour l'éthique)
    reasons = []
    if failed >= 3:
        reasons.append(f"{failed} échecs de connexion récents")
    if new_ip:
        reasons.append("Adresse IP jamais utilisée auparavant")
    if new_dv:
        reasons.append("Nouvel appareil ou navigateur")
    if hour < 6 or hour >= 23:
        reasons.append(f"Heure inhabituelle ({hour}h)")

    return jsonify({
        'riskScore': risk,
        'level': level,
        'reasons': reasons,
        'model': 'IsolationForest',
    })


# ── MODULE 1B — Assistant de bio de profil (Gemini / Claude / Sans LLM) ───────
from bio_assistant import generate_bio, compare_all_providers

@app.route('/api/ai/bio/generate', methods=['POST'])
def bio_generate():
    """Génère une bio de profil optimisée via Gemini (ou modèle spécifié)."""
    data = request.get_json(force=True, silent=True) or {}
    job = str(data.get('job', '')).strip()
    if not job:
        return jsonify({'error': 'Le champ métier (job) est requis.'}), 400

    experience = str(data.get('experience', 'Plusieurs années')).strip()
    specialties = data.get('specialties', [])
    zone = str(data.get('zone', 'Région locale')).strip()
    tone = str(data.get('tone', 'professionnel')).strip()
    provider = str(data.get('provider', 'gemini')).strip()

    result = generate_bio(job, experience, specialties, zone, tone, provider)
    return jsonify(result)


@app.route('/api/ai/bio/compare', methods=['POST'])
def bio_compare():
    """
    Exécute le benchmark comparatif entre :
    - Gemini (Google - Retenu)
    - Claude (AnthropicProvider)
    - Mode sans LLM (Gabarit fixe)
    """
    data = request.get_json(force=True, silent=True) or {}
    job = str(data.get('job', 'Plombier')).strip() or 'Plombier'
    experience = str(data.get('experience', '5 ans')).strip() or '5 ans'
    specialties = data.get('specialties', ['Dépannage d\'urgence', 'Installation sanitaire'])
    zone = str(data.get('zone', 'Paris et région parisienne')).strip() or 'Paris'
    tone = str(data.get('tone', 'professionnel')).strip() or 'professionnel'

    result = compare_all_providers(job, experience, specialties, zone, tone)
    return jsonify(result)


if __name__ == '__main__':
    load_models()
    print("\n🚀 AI Service démarré sur http://localhost:8001")
    app.run(host='0.0.0.0', port=8001, debug=False)
