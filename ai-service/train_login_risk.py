"""
Entraîne un modèle de détection d'anomalies de connexion (Isolation Forest).
À placer dans ai-service/ et lancer :  python train_login_risk.py

Les données sont SYNTHÉTIQUES : on simule le comportement "normal" d'un
utilisateur (connexions en journée, peu d'échecs, même IP / même appareil).
Isolation Forest apprend ce qui est normal ; tout ce qui s'en éloigne
obtient un score d'anomalie élevé.
"""
import os
import numpy as np
import joblib
from sklearn.ensemble import IsolationForest

rng = np.random.default_rng(42)
N = 3000

hour    = np.clip(rng.normal(15, 4, N), 0, 23).round()       # heure de connexion
failed  = np.minimum(rng.poisson(0.2, N), 6)                 # échecs récents
new_ip  = rng.binomial(1, 0.10, N)                           # nouvelle IP ?
new_dev = rng.binomial(1, 0.10, N)                           # nouvel appareil ?
gap     = np.clip(rng.exponential(24, N), 0, 720)            # heures depuis dernière connexion

X = np.column_stack([hour, failed, new_ip, new_dev, gap])

model = IsolationForest(n_estimators=200, contamination=0.05, random_state=42)
model.fit(X)

os.makedirs("models", exist_ok=True)
joblib.dump(model, "models/login_anomaly.pkl")
print("[OK] modèle sauvegardé : models/login_anomaly.pkl")

# --- Vérification rapide : 5 scénarios ---------------------------------
def to_risk(s):
    return int(round(min(100, max(0, (0.15 - s) / 0.30 * 100))))

cases = {
    "Connexion normale (14h)":               [14, 0, 0, 0, 20],
    "Nouvelle IP seule (14h)":               [14, 0, 1, 0, 20],
    "Nuit (3h), meme IP/appareil":           [3, 0, 0, 0, 20],
    "2 echecs + nouvel appareil":            [15, 2, 0, 1, 20],
    "Nuit + nouvelle IP + nouvel appareil":  [3, 0, 1, 1, 5],
}
for name, v in cases.items():
    s = model.decision_function([v])[0]
    print(f"{name:42s} score brut={s:+.3f}  risque={to_risk(s)}")
