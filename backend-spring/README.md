# 🏠 HomeCare Backend - Spring Boot 3.2.5

Backend complet pour la plateforme HomeCare avec **Spring Boot 3 (Java 17)** et **PostgreSQL**.

## 🚀 Démarrage

```bash
# Compiler le projet
mvn clean package -DskipTests

# Lancer le serveur
mvn spring-boot:run
```

Le serveur tourne sur **http://localhost:5000**.

## 🗄️ Configuration Base de Données

Fichier `src/main/resources/application.properties` :
- **Hôte** : `localhost`
- **Port** : `5433`
- **Base** : `homecare_db`
- **Utilisateur** : `postgres`
- **Mot de passe** : *(vide)*

## 📧 Comptes de test

| Rôle | Email | Mot de passe |
|------|-------|-------------|
| Client | `client@homecare.com` | `password123` |
| Prestataire | `pro@homecare.com` | `password123` |
| Prestataire 2 | `provider2@homecare.com` | `password123` |
| Admin | `admin@homecare.com` | `password123` |

## 📡 Endpoints REST API

- `POST /api/auth/login` : Connexion JWT
- `POST /api/auth/register` : Inscription
- `GET /api/auth/me` : Profil de l'utilisateur connecté
- `POST /api/auth/change-password` : Changement mot de passe
- `POST /api/auth/forgot-password` : Mot de passe oublié
- `GET /api/profile` : Profil complet
- `PUT /api/profile` : Mise à jour profil
- `DELETE /api/profile` : Suppression compte
- `GET /api/providers` : Liste des prestataires vérifiés
- `GET /api/providers/{id}` : Détails d'un prestataire
- `GET /api/categories` : Catégories de services
- `GET /api/bookings` : Liste des réservations
- `POST /api/bookings` : Créer une réservation
- `GET /api/bookings/{id}` : Détails d'une réservation avec timeline
- `PUT /api/bookings/{id}/status` : Mise à jour statut réservation
- `GET /api/disputes` : Liste des litiges
- `POST /api/disputes` : Déclarer un litige
- `PUT /api/disputes/{id}/investigate` : Ouvrir enquête (Admin)
- `PUT /api/disputes/{id}/resolve` : Résoudre litige (Admin)
- `GET /api/admin/stats` : Statistiques tableau de bord admin
- `GET /api/admin/users` : Liste des utilisateurs (Admin)
- `GET /api/reviews` : Avis clients
- `POST /api/reviews` : Publier un avis
- `GET /api/notifications` : Notifications
- `GET /api/health` : État du serveur et connexion PostgreSQL
