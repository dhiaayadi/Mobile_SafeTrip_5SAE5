# 🏠 HomeCare Backend API

Backend complet pour la plateforme HomeCare avec **PostgreSQL** réel — pas de Docker, pas de Keycloak.

## ✅ État du projet

| Module | Status | Détails |
|--------|--------|---------|
| 🔐 Authentification (JWT) | ✅ Complet | Register, Login, /me, change-password, forgot-password |
| 👤 Profil | ✅ Complet | GET/PUT profil, avatar, notifications, suppression compte |
| 📋 Réclamations (Disputes) | ✅ Complet | CRUD + workflow admin (enquête → résolution → clôture) |
| 🔧 Prestataires | ✅ Complet | Listing, détail, avis, disponibilités, vérification admin |
| 📅 Réservations | ✅ Complet | CRUD, timeline, statuts en temps réel |
| 💳 Paiements (Escrow) | ✅ Complet | Créer, bloquer, libérer, rembourser |
| ⭐ Avis | ✅ Complet | Créer, lister, mise à jour automatique du rating |
| 💬 Chat | ✅ Complet | Messages par booking, envoi, marquer lu |
| 🔔 Notifications | ✅ Complet | Liste, non-lues, marquer lu, supprimer |
| 📊 Admin Dashboard | ✅ Complet | Stats, gestion utilisateurs, journal d'audit |
| 🗃️ Catégories | ✅ Complet | 8 catégories de services |

## 🚀 Démarrage rapide

```bash
cd backend

# Initialiser la base de données (une seule fois)
npm run db:init
npm run db:seed

# Démarrer le serveur
npm run dev
```

Le serveur tourne sur **http://localhost:5000**

## 📧 Comptes de test

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Client | `client@homecare.com` | `password123` |
| Prestataire | `pro@homecare.com` | `password123` |
| Prestataire 2 | `provider2@homecare.com` | `password123` |
| Admin | `admin@homecare.com` | `password123` |

## 📡 Endpoints API

### Authentification
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| POST | `/api/auth/register` | Inscription (client ou prestataire) |
| POST | `/api/auth/login` | Connexion → JWT token |
| GET | `/api/auth/me` | Profil utilisateur connecté |
| POST | `/api/auth/change-password` | Changer le mot de passe |
| POST | `/api/auth/forgot-password` | Mot de passe oublié |

### Profil
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/profile` | Récupérer le profil complet |
| PUT | `/api/profile` | Mettre à jour le profil |
| PATCH | `/api/profile/notifications` | Préférences de notification |
| PATCH | `/api/profile/avatar` | Mettre à jour l'avatar |
| DELETE | `/api/profile` | Supprimer le compte |

### Réclamations (Disputes)
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/disputes` | Mes réclamations (toutes pour admin) |
| POST | `/api/disputes` | Créer une réclamation |
| GET | `/api/disputes/:id` | Détails + timeline |
| PUT | `/api/disputes/:id/investigate` | Admin: ouvrir enquête |
| PUT | `/api/disputes/:id/resolve` | Admin: résoudre (refund/partial/payout/mediation) |
| PUT | `/api/disputes/:id/close` | Admin: clôturer |

### Prestataires
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/providers` | Liste des prestataires vérifiés |
| GET | `/api/providers/:id` | Profil + avis + documents |
| GET | `/api/providers/:id/reviews` | Avis paginés |
| GET | `/api/providers/:id/availability` | Horaires de travail |
| PUT | `/api/providers/:id/verify` | Admin: vérifier/rejeter |
| PUT | `/api/providers/:id/suspend` | Admin: suspendre |

### Réservations
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/bookings` | Mes réservations |
| POST | `/api/bookings` | Créer une réservation |
| GET | `/api/bookings/:id` | Détails + timeline |
| PUT | `/api/bookings/:id/status` | Mettre à jour le statut |

### Paiements
| Méthode | Endpoint | Description |
|---------|----------|-------------|
| GET | `/api/payments` | Mes paiements |
| POST | `/api/payments` | Paiement escrow (bloquer) |
| PUT | `/api/payments/:id/release` | Libérer au prestataire |
| PUT | `/api/payments/:id/refund` | Admin: rembourser |

## 🗄️ Base de données PostgreSQL

13 tables créées dans `homecare_db` :
- `users` — Utilisateurs (client, prestataire, admin)
- `providers` — Profils prestataires étendus
- `provider_documents` — Documents de vérification
- `service_categories` — Catégories de services
- `bookings` — Réservations
- `booking_timeline` — Historique des statuts
- `payments` — Paiements (escrow)
- `reviews` — Avis vérifiés
- `disputes` — Réclamations / litiges
- `dispute_timeline` — Historique des réclamations
- `notifications` — Notifications multicanal
- `chat_messages` — Messages chat
- `audit_logs` — Journal d'audit sécurité

## 🏗️ Structure du projet

```
backend/
├── .env                    # Configuration (DB, JWT, etc.)
├── package.json
├── src/
│   ├── server.js           # Point d'entrée Express
│   ├── config/
│   │   └── database.js     # Pool PostgreSQL
│   ├── middleware/
│   │   ├── auth.js         # JWT auth + RBAC
│   │   └── upload.js       # Multer file upload
│   ├── routes/
│   │   ├── auth.js         # Inscription, connexion, JWT
│   │   ├── profile.js      # Profil utilisateur
│   │   ├── disputes.js     # Réclamations + admin workflow
│   │   ├── providers.js    # Prestataires + admin gestion
│   │   ├── bookings.js     # Réservations
│   │   ├── payments.js     # Paiements escrow
│   │   ├── reviews.js      # Avis
│   │   ├── notifications.js # Notifications
│   │   ├── chat.js         # Chat
│   │   ├── categories.js   # Catégories services
│   │   └── admin.js        # Dashboard admin + stats
│   └── database/
│       ├── init.js         # Création DB + tables
│       └── seed.js         # Données de test
```
