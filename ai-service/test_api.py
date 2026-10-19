"""
Script de test interactif pour valider les deux modèles XGBoost via l'API REST.
Usage : py -3 test_api.py
"""
import sys, os
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

import urllib.request
import json

BASE_URL = "http://localhost:8001/api/ai"

def test_health():
    print("\n--- 1. Test Endpoint Santé ---")
    req = urllib.request.Request(f"{BASE_URL}/health")
    with urllib.request.urlopen(req) as response:
        res = json.loads(response.read().decode('utf-8'))
        print("Réponse /health :", res)
        assert res["status"] == "ok"
        assert res["risk_model_loaded"] is True
        assert res["acceptance_model_loaded"] is True
    print("[SUCCÈS] Service en ligne et modèles chargés !")

def test_module_1():
    print("\n--- 2. Test Module 1 : Risque Prestataire (XGBoost) ---")
    # Cas 1 : Prestataire fiable
    safe_data = {
        "cancellation_rate": 0.02,
        "delay_count": 0,
        "avg_rating": 4.9,
        "dispute_count": 0,
        "completed_jobs": 150
    }
    # Cas 2 : Prestataire à risque élevé
    risky_data = {
        "cancellation_rate": 0.45,
        "delay_count": 7,
        "avg_rating": 2.3,
        "dispute_count": 5,
        "completed_jobs": 10
    }

    for label, payload in [("Profil Fiable", safe_data), ("Profil Risqué", risky_data)]:
        req = urllib.request.Request(
            f"{BASE_URL}/risk-score",
            data=json.dumps(payload).encode('utf-8'),
            headers={"Content-Type": "application/json"}
        )
        with urllib.request.urlopen(req) as resp:
            data = json.loads(resp.read().decode('utf-8'))
            print(f"\n{label} :")
            print(f"  -> Niveau de risque : {data['icon']} {data['risk_level'].upper()}")
            print(f"  -> Score de risque  : {data['risk_score']}")
            print(f"  -> Confiance modèle : {round(data['confidence']*100, 1)}%")

def test_module_3():
    print("\n--- 3. Test Module 3 : Planification Dynamique & Acceptation (XGBoost) ---")
    payload = {
        "category": "plomberie",
        "distance_km": 3.5,
        "is_available": True,
        "acceptance_rate": 0.92,
        "cancellation_rate": 0.01
    }
    req = urllib.request.Request(
        f"{BASE_URL}/acceptance-probability",
        data=json.dumps(payload).encode('utf-8'),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        print("\nDemande d'intervention :")
        print(f"  -> Probabilité d'acceptation : {data['percentage']}%")
        print(f"  -> Recommandation : {data['recommendation']}")

def test_module_1b_bio():
    print("\n--- 4. Test Module 1B : Assistant Bio de Profil (Gemini) ---")
    payload = {
        "job": "Plombier Chauffagiste",
        "experience": "8 ans d'expérience",
        "specialties": ["Recherche de fuite", "Chauffe-eau", "Dépannage"],
        "zone": "Tunis et Banlieue Nord",
        "tone": "professionnel"
    }
    req = urllib.request.Request(
        f"{BASE_URL}/bio/generate",
        data=json.dumps(payload).encode('utf-8'),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req) as resp:
        data = json.loads(resp.read().decode('utf-8'))
        print("Modèle utilisé :", data.get('model'))
        print("Latence :", data.get('metrics', {}).get('latency_ms'), "ms")
        print("Headline :", data.get('data', {}).get('headline'))
        print("Extrait Bio :", data.get('data', {}).get('bio', '')[:120], "...")
        assert data.get('data', {}).get('headline')
        assert data.get('data', {}).get('bio')

    print("\n--- 5. Test Comparateur (Gemini vs Claude vs Sans LLM) ---")
    req_comp = urllib.request.Request(
        f"{BASE_URL}/bio/compare",
        data=json.dumps(payload).encode('utf-8'),
        headers={"Content-Type": "application/json"}
    )
    with urllib.request.urlopen(req_comp) as resp:
        data_comp = json.loads(resp.read().decode('utf-8'))
        print("Fournisseurs comparés :", len(data_comp.get('comparison_table', [])))
        for row in data_comp.get('comparison_table', []):
            print(f"  • {row['name']} : {row['latency_ms']} ms | Conformité JSON: {row['json_conformity']}")


if __name__ == '__main__':
    try:
        test_health()
        test_module_1()
        test_module_3()
        test_module_1b_bio()
        print("\n==========================================")
        print("✅ TOUS LES TESTS DES MODÈLES SONT VALIDÉS !")
        print("==========================================")
    except Exception as e:
        print("[ERREUR]", e)
