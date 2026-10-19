# =====================================================================
# À COLLER dans ai-service/main.py  (3 morceaux : A, B, C)
# =====================================================================

# ---------- A) Juste après `acceptance_model = None` (variables globales) ----------
login_model = None


# ---------- B) Dans la fonction load_models(), ajouter à la fin ----------
#   global login_model       <- à ajouter avec les autres `global`
#
#   login_path = os.path.join(MODELS_DIR, 'login_anomaly.pkl')
#   if os.path.exists(login_path):
#       login_model = joblib.load(login_path)
#       print("[OK] login_anomaly chargé")
#   else:
#       print("[WARN] login_anomaly.pkl introuvable — lancez train_login_risk.py")


# ---------- C) Avant le bloc `if __name__ == '__main__':` ----------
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
