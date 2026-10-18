"""
Entraînement des deux modèles XGBoost et sauvegarde en .pkl
"""
import sys, os
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import pandas as pd
import numpy as np
import joblib
from xgboost import XGBClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score
from data.generate_data import generate_risk_data, generate_acceptance_data

MODELS_DIR = os.path.join(os.path.dirname(__file__), 'models')
os.makedirs(MODELS_DIR, exist_ok=True)
DATA_DIR = os.path.join(os.path.dirname(__file__), 'data')
os.makedirs(DATA_DIR, exist_ok=True)

# ─────────────────────────────────────────────
# MODEL 1 — Risque prestataire (3 classes)
# ─────────────────────────────────────────────
def train_risk_model():
    print("\n=== MODULE 1 - Modele de risque prestataire ===")
    df = generate_risk_data(3000)
    df.to_csv(os.path.join(DATA_DIR, 'risk_training.csv'), index=False)

    X = df[['cancellation_rate','delay_count','avg_rating','dispute_count','completed_jobs']]
    y = df['risk_label']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = XGBClassifier(
        n_estimators=200,
        max_depth=5,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        eval_metric='mlogloss',
        num_class=3,
        random_state=42
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred, target_names=['faible','moyen','eleve']))

    path = os.path.join(MODELS_DIR, 'risk_model.pkl')
    joblib.dump(model, path)
    print(f"[OK] Modele sauvegarde -> {path}")
    return model


# ─────────────────────────────────────────────
# MODEL 2 — Probabilité d'acceptation (binaire)
# ─────────────────────────────────────────────
def train_acceptance_model():
    print("\n=== MODULE 3 - Modele d'acceptation prestataire ===")
    df = generate_acceptance_data(3000)
    df.to_csv(os.path.join(DATA_DIR, 'acceptance_training.csv'), index=False)

    X = df[['category_id','distance_km','is_available','acceptance_rate','cancellation_rate']]
    y = df['accepted']

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    model = XGBClassifier(
        n_estimators=200,
        max_depth=4,
        learning_rate=0.1,
        subsample=0.8,
        colsample_bytree=0.8,
        eval_metric='logloss',
        random_state=42
    )
    model.fit(X_train, y_train, eval_set=[(X_test, y_test)], verbose=False)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"Accuracy: {acc:.4f}")
    print(classification_report(y_test, y_pred, target_names=['refuse','accepte']))

    path = os.path.join(MODELS_DIR, 'acceptance_model.pkl')
    joblib.dump(model, path)
    print(f"[OK] Modele sauvegarde -> {path}")
    return model


if __name__ == '__main__':
    train_risk_model()
    train_acceptance_model()
    print("\n[OK] Les deux modeles sont prets !")
