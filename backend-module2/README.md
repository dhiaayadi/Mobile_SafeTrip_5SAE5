
# 🚀 SafeTrip - Backend Module 2 : Exploration & Assistance
**Node.js (Express) & PostgreSQL**

Ce backend propulse le **Module 2 — Exploration & Assistance** de l'application SafeTrip :
* Gestion des lieux réels en Tunisie (hôtels, restaurants, pharmacies, hôpitaux, commissariats, sites touristiques, commerces).
* Coordonnées GPS réelles et calcul de distance géodésique (formule de Haversine).
* Recherche par mot-clé, filtrage par catégorie et par rayon kilométrique.
* Gestion des avis voyageurs et niveau de sécurité ressenti.

---

## 🛠️ Stack Technique

* **Runtime :** Node.js (v18+)
* **Framework :** Express.js
* **Base de données :** PostgreSQL
* **Pilote PostgreSQL :** `pg` (node-postgres avec pool de connexions)
* **Port :** `8081`

---

## ⚙️ Configuration (`.env`)

Créez ou modifiez le fichier `.env` dans le dossier `backend-module2/` :

```env
PORT=8081

# Connexion PostgreSQL (Option 1 : URL complète - idéal Supabase / Neon / Render)
# DATABASE_URL=postgres://postgres:motdepasse@localhost:5432/safetrip_module2

# Connexion PostgreSQL (Option 2 : Paramètres individuels en local)
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=safetrip_module2
```

> **Note :** La base `safetrip_module2` doit être créée au préalable dans PostgreSQL :
> ```sql
> CREATE DATABASE safetrip_module2;
> ```
> Au premier démarrage, le serveur **crée automatiquement les tables `places` et `reviews` et insère les 19 lieux réels de Tunisie**.

---

## 🚀 Démarrage

```bash
# Installation des dépendances
npm install

# Démarrage en mode production
npm start

# Ou démarrage avec rechargement automatique (développement)
npm run dev
```

---

## 📡 Endpoints de l'API

### 1. Lieux (`/api/places`)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/places` | Liste des lieux (options : `?type=hotel&query=tunis&lat=36.8&lng=10.1&radius=15`) |
| `GET` | `/api/places/:id` | Détails d'un lieu (optionnel : `?lat=...&lng=...` pour calculer la distance) |
| `GET` | `/api/places/types` | Liste des catégories supportées |
| `POST` | `/api/places` | Ajouter un nouveau lieu |
| `PUT` | `/api/places/:id` | Modifier un lieu existant |
| `DELETE` | `/api/places/:id` | Supprimer un lieu |

### 2. Avis & Sécurité (`/api/places/:id/reviews`)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/places/:placeId/reviews` | Liste des avis d'un lieu |
| `POST` | `/api/places/:placeId/reviews` | Ajouter un avis (recalcule la note moyenne automatiquement) |
| `GET` | `/api/reviews` | Liste globale de tous les avis |

---

## 📱 Compatibilité Flutter
Ce backend est 100% compatible avec le frontend Flutter existant sans changer une seule ligne :
* Sur émulateur Android : `http://10.0.2.2:8081/api/places`
* Sur Windows / Web : `http://localhost:8081/api/places`
