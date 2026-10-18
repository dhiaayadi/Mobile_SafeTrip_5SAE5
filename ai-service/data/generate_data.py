"""
Génération de données synthétiques pour entraîner les deux modèles XGBoost.
"""
import numpy as np
import pandas as pd

np.random.seed(42)
N = 2000

# ─────────────────────────────────────────────
# MODULE 1 — Risque prestataire
# ─────────────────────────────────────────────
def generate_risk_data(n=N):
    cancellation_rate = np.random.beta(2, 5, n)       # 0-1, skewed low
    delay_count       = np.random.poisson(2, n)        # nb retards
    avg_rating        = np.clip(np.random.normal(4.0, 0.8, n), 1, 5)
    dispute_count     = np.random.poisson(0.5, n)
    completed_jobs    = np.random.randint(5, 300, n)

    # Règle métier pour label
    risk_score_raw = (
        cancellation_rate * 3.0
        + delay_count * 0.3
        + (5 - avg_rating) * 0.5
        + dispute_count * 1.5
        - completed_jobs * 0.005
        + np.random.normal(0, 0.2, n)
    )

    # 0=faible, 1=moyen, 2=élevé
    labels = np.where(risk_score_raw < 1.0, 0,
             np.where(risk_score_raw < 2.5, 1, 2))

    df = pd.DataFrame({
        'cancellation_rate': cancellation_rate,
        'delay_count':       delay_count,
        'avg_rating':        avg_rating,
        'dispute_count':     dispute_count,
        'completed_jobs':    completed_jobs,
        'risk_label':        labels
    })
    return df


# ─────────────────────────────────────────────
# MODULE 3 — Probabilité d'acceptation
# ─────────────────────────────────────────────
CATEGORIES = ['plomberie','electricite','climatisation','peinture',
              'menuiserie','serrurerie','nettoyage','electromenager']
CAT_MAP = {c: i for i, c in enumerate(CATEGORIES)}

def generate_acceptance_data(n=N):
    category_id      = np.random.randint(0, len(CATEGORIES), n)
    distance_km      = np.random.exponential(8, n).clip(0.5, 50)
    is_available     = np.random.binomial(1, 0.75, n)
    acceptance_rate  = np.random.beta(4, 2, n)   # historique acceptation
    cancellation_rate= np.random.beta(1, 6, n)   # historique annulation

    prob_raw = (
        is_available * 0.5
        + acceptance_rate * 0.8
        - cancellation_rate * 0.6
        - distance_km * 0.01
        + np.random.normal(0, 0.1, n)
    )
    prob_norm = 1 / (1 + np.exp(-prob_raw * 2))   # sigmoid
    accepted  = (prob_norm > np.random.uniform(0, 1, n)).astype(int)

    df = pd.DataFrame({
        'category_id':      category_id,
        'distance_km':      distance_km,
        'is_available':     is_available,
        'acceptance_rate':  acceptance_rate,
        'cancellation_rate':cancellation_rate,
        'accepted':         accepted
    })
    return df


if __name__ == '__main__':
    risk_df = generate_risk_data()
    acc_df  = generate_acceptance_data()
    risk_df.to_csv('data/risk_training.csv', index=False)
    acc_df.to_csv('data/acceptance_training.csv', index=False)
    print(f"[OK] risk_training.csv ({len(risk_df)} lignes)")
    print(f"[OK] acceptance_training.csv ({len(acc_df)} lignes)")
    print("Distribution risque:", risk_df['risk_label'].value_counts().to_dict())
    print("Distribution acceptation:", acc_df['accepted'].value_counts().to_dict())
