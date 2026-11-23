# 🌍 SafeTrip — Plateforme Intelligente d'Assistance & Sécurité Voyage

[![Flutter](https://img.shields.io/badge/Flutter-3.x-02569B?logo=flutter&logoColor=white)](https://flutter.dev)
[![Dart](https://img.shields.io/badge/Dart-3.x-0175C2?logo=dart&logoColor=white)](https://dart.dev)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15+-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-3_Flash_Preview-8E75C2?logo=google&logoColor=white)](https://ai.google.dev)
[![OSRM](https://img.shields.io/badge/OSRM-Routing_Engine-FF6F00)](http://project-osrm.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **SafeTrip** est une solution mobile et serveur complète conçue pour accompagner, orienter et protéger les touristes et voyageurs en temps réel. Elle combine cartographie interactive, assistance d'urgence SOS avec vision multimodale par Intelligence Artificielle (Google Gemini 3 Flash Preview), journal de voyage multimédia, calcul d'itinéraires sécurisés et gestion centralisée des données dans PostgreSQL.

---

## 📑 Sommaire

1. [🌟 Présentation Générale](#-présentation-générale)
2. [🎭 Scénarios d'Utilisation Complets (User Journeys)](#-scénarios-dutilisation-complets-user-journeys)
   - [Scénario 1 : Inscription, Connexion & Mot de Passe Oublié](#scénario-1--inscription-connexion--mot-de-passe-oublié)
   - [Scénario 2 : Arrivée en Tunisie & Exploration de Lieux à Proximité](#scénario-2--arrivée-en-tunisie--exploration-de-lieux-à-proximité)
   - [Scénario 3 : Situation d'Urgence & Diagnostic d'Accident par IA Multimodale](#scénario-3--situation-durgence--diagnostic-daccident-par-ia-multimodale)
   - [Scénario 4 : Mode Sécurité Discret en Zone Sensible](#scénario-4--mode-sécurité-discret-en-zone-sensible)
   - [Scénario 5 : Planification d'Itinéraire & Journal de Voyage Multimédia](#scénario-5--planification-ditinéraire--journal-de-voyage-multimédia)
3. [📊 Matrice Complète de Toutes les Gestions (CRUD Métier)](#-matrice-complète-de-toutes-les-gestions-crud-métier)
   - [A. Gestion des Utilisateurs & Authentification](#a-gestion-des-utilisateurs--authentification)
   - [B. Gestion des Lieux d'Intérêt & Catégories (POI)](#b-gestion-des-lieux-dintérêt--catégories-poi)
   - [C. Gestion des Avis, Notes & Sécurité Perçue](#c-gestion-des-avis-notes--sécurité-perçue)
   - [D. Gestion des Urgences SOS & Incidents IA](#d-gestion-des-urgences-sos--incidents-ia)
   - [E. Gestion des Itinéraires & Navigation (OSRM)](#e-gestion-des-itinéraires--navigation-osrm)
   - [F. Gestion du Journal de Voyage & Souvenirs Photos](#f-gestion-du-journal-de-voyage--souvenirs-photos)
4. [🧩 Catalogue Exhaustif de Toutes les Fonctionnalités par Écran](#-catalogue-exhaustif-de-toutes-les-fonctionnalités-par-écran)
5. [🏗️ Architecture Technique & Micro-Services](#️-architecture-technique--micro-services)
6. [🗄️ Règle Absolue de Base de Données (PostgreSQL vs SQFlite)](#️-règle-absolue-de-base-de-données-postgresql-vs-sqflite)
7. [📁 Structure Détaillée du Répertoire](#-structure-détaillée-du-répertoire)
8. [🚀 Guide d'Installation & Démarrage Pas à Pas](#-guide-dinstallation--démarrage-pas-à-pas)
9. [📡 Référentiel Exhaustif des Endpoints API](#-référentiel-exhaustif-des-endpoints-api)
10. [📱 Configuration Réseau Multi-Appareils (api_config.dart)](#-configuration-réseau-multi-appareils-apiconfigdart)
11. [🎨 Charte Graphique & UI Standards](#-charte-graphique--ui-standards)

---

## 🌟 Présentation Générale

Lors d'un séjour à l'étranger ou dans une région inconnue, les voyageurs font face à quatre défis majeurs :
1. **L'orientation immédiate** vers des structures fiables (hôpitaux, pharmacies, commissariats, hôtels certifiés).
2. **La gestion du danger ou de l'accident** sans barrière de langue et avec assistance intelligente immédiate.
3. **La transmission rapide de signaux d'alerte** géolocalisés aux proches et aux forces de sécurité.
4. **La conservation et la planification** de leur itinéraire de vacances en toute sérénité.

**SafeTrip** résout ces problématiques à travers une architecture modulaire composée d'une application Flutter et de trois micro-services Node.js interconnectés à PostgreSQL.

---

## 🎭 Scénarios d'Utilisation Complets (User Journeys)

### Scénario 1 : Inscription, Connexion & Mot de Passe Oublié

```text
[ Voyageur ] 
     │
     ├── 1. Ouvre SafeTrip ──> [ SplashScreen ] ──> Vérifie le JWT local
     │                             │
     │                             └── Si inexistant ou expiré ──> [ LoginScreen ]
     │
     ├── 2. Option A : Connexion Sociale en 1 Clic (Google Sign-In ou Facebook)
     │         │
     │         └── Récupère l'idToken OIDC ──> Valide sur le Backend ──> Émet JWT SafeTrip
     │
     ├── 3. Option B : Inscription Classique (Nom, Email, Téléphone, Mot de passe)
     │         │
     │         └── Mot de passe hashé bcrypt (10 rounds) ──> Compte créé dans PostgreSQL
     │
     └── 4. Cas : Mot de Passe Oublié (Forgot Password)
               │
               ├── Clique sur "Mot de passe oublié ?" ──> Saisit son email
               │
               ├── Le backend génère un code cryptographique à 6 chiffres via crypto.randomInt
               │   et l'enregistre avec expiration atomique : NOW() + INTERVAL '15 minutes'
               │
               ├── Réception d'un courriel HTML stylisé via Nodemailer (SMTP Gmail)
               │
               ├── L'utilisateur colle le code à 6 chiffres et saisit son nouveau mot de passe
               │
               ├── Le frontend élimine automatiquement les espaces accidentels (.replaceAll(' ', ''))
               │
               └── Succès ──> Mot de passe mis à jour dans PostgreSQL ──> Redirection /login
```

---

### Scénario 2 : Arrivée en Tunisie & Exploration de Lieux à Proximité

```text
[ Arrivée du Voyageur à Tunis-Carthage (GPS: 36.851, 10.227) ]
     │
     ├── 1. Ouvre l'onglet "Carte & Lieux" (Module 2 - Port 8081)
     │
     ├── 2. SafeTrip récupère automatiquement la géolocalisation GPS du smartphone
     │
     ├── 3. Envoi au backend : GET /api/places?lat=36.851&lng=10.227&radius=20
     │
     ├── 4. Le serveur calcule la distance géodésique de chaque lieu via la formule de Haversine :
     │      d = 2 * R * asin(sqrt(sin²(Δlat/2) + cos(lat1)*cos(lat2)*sin²(Δlng/2)))
     │
     ├── 5. Affichage d'une liste triée par proximité :
     │      • Clinique Les Oliviers (~5.2 km - Note 5.0 ★)
     │      • Pharmacie de Nuit (~1.4 km - Ouvert 24/7)
     │      • Hôtel Laico Tunis (~6.1 km)
     │
     ├── 6. L'utilisateur clique sur une clinique :
     │      • Visualise les horaires, le numéro de téléphone, l'adresse exacte.
     │      • Consulte les avis et le niveau de sécurité ressenti (Élevé / Modéré / Faible).
     │      • Lance la navigation GPS en temps réel.
     │
     └── 7. Ajout d'un nouveau lieu par le voyageur :
            • Clique sur le bouton flottant "Ajouter un lieu".
            • Remplit le formulaire (Nom, Catégorie, Adresse, Coordonnées GPS).
            • Enregistrement immédiat dans PostgreSQL.
            • Fermeture de l'écran avec Navigator.pop(context, true) qui recharge instantanément la liste.
```

---

### Scénario 3 : Situation d'Urgence & Diagnostic d'Accident par IA Multimodale

```text
[ Collision ou Accident sur la Route ]
     │
     ├── 1. Le voyageur appuie sur l'onglet central rouge "SOS"
     │
     ├── 2. Choix de l'urgence : "Accident de la route" (Police / Ambulance)
     │
     ├── 3. Prise de photo en direct de l'état des véhicules ou des dégâts
     │
     ├── 4. Envoi de l'image au backend Node.js (Port 3000)
     │
     ├── 5. Analyse Multimodale par Google Gemini 3 Flash Preview :
     │      • Détection du type précis : "Accident avec déformation du bouclier avant et carambolage".
     │      • Évaluation automatique du niveau de sévérité : "Moyen / Élevé (96% de certitude)".
     │      • Conseils de sécurité immédiats retournés : "Couper le contact, enfiler les gilets jaunes,
     │        se placer derrière la glissière de sécurité".
     │
     ├── 6. Action en 1 clic :
     │      • "✨ Rédiger avec IA" : Génère le rapport d'incident complet pré-rempli.
     │      • "✨ Ré-analyser" : Relance l'évaluation si un nouvel angle de vue est fourni.
     │
     └── 7. Transmission :
            • Signalement stocké dans PostgreSQL (table incident_reports).
            • Bouton direct "Appeler 17" (Police Secours) ou "Appeler 198" (Protection Civile).
            • Notification SMS d'urgence transmise aux contacts de confiance.
```

---

### Scénario 4 : Mode Sécurité Discret en Zone Sensible

```text
[ Voyageur se déplaçant de nuit dans une ruelle isolée ]
     │
     ├── 1. Active l'option "Mode Silencieux / Tchat Discret"
     │
     ├── 2. L'application coupe tout son, tout flash lumineux et diminue la luminosité d'écran
     │
     ├── 3. Transmission en tâche de fond de la position GPS actualisée toutes les 30 secondes
     │
     ├── 4. Accès à l'Assistant Chat IA de Sécurité (Chatbot 24/7) :
     │      • L'utilisateur tape discrètement : "Je me sens suivi, que dois-je faire ?"
     │      • L'IA répond calmement avec les consignes : "Rapprochez-vous d'un commerce éclairé,
     │        ne courez pas brusquement, j'ai noté votre position GPS actuelle".
     │
     └── 5. Possibilité de déclencher une alerte panique silencieuse envoyée aux proches.
```

---

### Scénario 5 : Planification d'Itinéraire & Journal de Voyage Multimédia

```text
[ Voyageur planifiant son escapade vers Sidi Bou Saïd et Carthage ]
     │
     ├── 1. Ouvre le Module 4 : Planificateur d'Itinéraire (Port 8083)
     │
     ├── 2. Saisit le point de départ et les étapes désirées
     │
     ├── 3. Le serveur interroge le moteur de routage OSRM :
     │      • Calcule le trajet routier optimal et la durée estimée.
     │      • Génère le polyline d'itinéraire et les instructions virage par virage.
     │
     ├── 4. Recommandations par IA :
     │      • L'IA suggère des arrêts touristiques et des plages sécurisées sur le trajet.
     │
     └── 5. Sauvegarde dans le "Journal de Voyage" :
            • Ajout d'une entrée avec titre, description, date et localisation.
            • Téléversement des photos souvenirs (traitées par Multer et archivées).
            • Les souvenirs restent consultables même hors-ligne via la synchronisation locale.
```

---

## 📊 Matrice Complète de Toutes les Gestions (CRUD Métier)

### A. Gestion des Utilisateurs & Authentification
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Création de Compte** | `POST /api/auth/register` | Nom, email, mot de passe, téléphone | Vérification unicité email, salage bcrypt (10 rounds). |
| **Authentification Standard** | `POST /api/auth/login` | Email, mot de passe | Vérification mot de passe, émission JWT signé (7 jours). |
| **Authentification Sociale** | `POST /api/auth/google` & `/facebook` | ID Token Google / Token Facebook | Validation par Google Auth Library, création idempotente. |
| **Mot de Passe Oublié** | `POST /api/auth/forgot-password` | Email | Code 6 chiffres crypto, expiration PostgreSQL `NOW() + INTERVAL '15 min'`. |
| **Réinitialisation Mot de Passe**| `POST /api/auth/reset-password` | Email, code, nouveau mot de passe | Vérification non-expiré, sanitisation espaces, bcrypt, flag `used=true`. |
| **Consultation Profil** | `GET /api/user/profile` | ID utilisateur (JWT) | Renvoie profil, bio, nationalité, contacts enregistrés. |
| **Mise à Jour Profil** | `PUT /api/user/profile` | Nom, téléphone, bio, nationalité | Mise à jour atomique dans la table `users`. |
| **Téléversement Avatar** | `POST /api/user/avatar` | Fichier image / base64 | Enregistrement de l'avatar et mise à jour de l'URL profil. |
| **Contacts d'Urgence** | `GET/POST /api/user/contacts` | Nom, relation, téléphone international| Liste des proches prévenus en cas de déclenchement SOS. |

---

### B. Gestion des Lieux d'Intérêt & Catégories (POI)
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Lister les Lieux** | `GET /api/places` | `type`, `query`, `lat`, `lng`, `radius` | Filtre dynamique par catégorie, tri géodésique par distance. |
| **Consulter un Lieu** | `GET /api/places/:id` | ID lieu, `lat`, `lng` optionnels | Détails complets, horaires, photos, note moyenne, distance. |
| **Ajouter un Lieu** | `POST /api/places` | Nom, type, adresse, latitude, longitude, tél | Inséré dans PostgreSQL ; catégorie validée parmi la liste certifiée. |
| **Modifier un Lieu** | `PUT /api/places/:id` | Tous champs modifiables | Contrôle des droits et mise à jour dans PostgreSQL. |
| **Supprimer un Lieu** | `DELETE /api/places/:id` | ID lieu | Suppression en cascade des avis associés. |
| **Lister les Catégories** | `GET /api/places/types` | Types certifiés | Hôpital, Clinique, Pharmacie, Hôtel, Restaurant, Commerce, Police. |

---

### C. Gestion des Avis, Notes & Sécurité Perçue
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Lister les Avis d'un Lieu** | `GET /api/places/:placeId/reviews` | ID lieu | Liste des commentaires avec note, date et auteur. |
| **Ajouter un Avis** | `POST /api/places/:placeId/reviews`| `rating` (1-5), `comment`, `safety_score` | Insère l'avis et **recalcule automatiquement** la note moyenne du lieu. |
| **Évaluation Sécurité** | Attribut `safety_level` | Score de sécurité ressenti (1 à 5) | Permet aux voyageuses et touristes d'évaluer le quartier. |

---

### D. Gestion des Urgences SOS & Incidents IA
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Déclencher Alerte SOS** | `POST /api/sos/alert` | Latitude, longitude, type d'urgence | Journalisé dans `emergency_logs`, notification envoyée aux secours. |
| **Analyse Vision Multimodale** | `POST /api/ai/vision-analyze` | Image d'accident (JPEG/PNG) | Traitement par **Gemini 3 Flash Preview** (type d'accident, sévérité, conseils). |
| **Enregistrement Incident** | `POST /api/sos/incident` | Rapport pré-rempli, photo, sévérité | Création dans la table `incident_reports` pour transmission police. |
| **Chatbot IA d'Assistance** | `POST /api/ai/chat` | Message voyageur, contexte d'urgence | Conseils de premiers secours et soutien psychologique 24/7. |

---

### E. Gestion des Itinéraires & Navigation (OSRM)
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Calculer Itinéraire** | `POST /api/itineraries/plan` | Origine, destination, waypoints | Calcul via l'API OSRM, retour des polylines, durées et distances. |
| **Sauvegarder Itinéraire** | `POST /api/itineraries` | Nom, géométrie du trajet, arrêts | Stocké dans PostgreSQL pour consultation ultérieure. |
| **Lister Itinéraires** | `GET /api/itineraries` | ID utilisateur | Historique des trajets planifiés du voyageur. |

---

### F. Gestion du Journal de Voyage & Souvenirs Photos
| Opération | Route API / Mécanisme | Entités & Données Impliquées | Règle Métier & Sécurité |
| :--- | :--- | :--- | :--- |
| **Créer une Entrée Journal** | `POST /api/journals` | Titre, récit, date, coordonnées, photo | Upload de fichier géré par Multer dans `uploads/memories`. |
| **Consulter les Entrées** | `GET /api/journals` | ID utilisateur | Flux chronologique des souvenirs avec vignettes photos. |
| **Supprimer un Souvenir** | `DELETE /api/journals/:id` | ID entrée | Suppression de l'enregistrement et du fichier média associé. |

---

## 🧩 Catalogue Exhaustif de Toutes les Fonctionnalités par Écran

### 1. `SplashScreen` & Démarrage
* Vérification automatique de l'existence et de la validité du jeton JWT dans le `FlutterSecureStorage`.
* Redirection transparente vers `/dashboard` si authentifié, ou vers `/login` dans le cas contraire.
* Test de connectivité automatique via `ApiConfig.probeReachableIp()`.

### 2. `LoginScreen` & `SignupScreen`
* Formulaires ergonomiques avec validation en temps réel (Regex emails, longueur mot de passe).
* Boutons d'authentification sociale stylisés Google et Facebook.
* Liens directs vers l'écran de récupération de mot de passe.
* Destruction de l'écran de Login lors de l'accès au Dashboard (`pushReplacementNamed('/dashboard')`).

### 3. `ForgotPasswordScreen` (Flux en 2 Écrans Unifiés)
* **Sous-vue 1 : Demande de code** avec champ email et envoi SMTP instantané.
* **Sous-vue 2 : Validation du code & Réinitialisation** avec champ dédié à 6 chiffres, contrôle de confirmation du mot de passe, suppression automatique des espaces, renvoi de code chronométré et pop-up de confirmation.

### 4. `DashboardScreen` (Écran d'Accueil)
* Barre d'état intégrée harmonisée (`Brightness.dark`, fond transparent).
* Carte de bienvenue personnalisée au prénom du voyageur.
* Accès rapide aux 4 fonctionnalités vedettes : *Rechercher un lieu*, *Déclencher SOS*, *Mon Journal*, *Mes Itinéraires*.
* Widget météo locale et conseils sécuritaires du jour.
* Barre de navigation inférieure `SafeTripBottomNavBar` à 5 onglets avec bouton SOS proéminent.

### 5. `SearchPlacesScreen` & `MapScreen` (Module Exploration)
* Barre de recherche textuelle temps réel.
* Filtres horizontaux interactifs : *Tous*, *Hôtels*, *Restaurants*, *Pharmacies*, *Hôpitaux*, *Commerces*.
* Calcul automatique de la distance et de la durée de trajet estimée.
* Bouton flottant *"Ajouter un lieu"* ouvrant `AddPlaceScreen`.
* Carte OpenStreetMap interactive avec marqueurs personnalisés par type d'établissement.

### 6. `PlaceDetailScreen` & `AddReviewScreen`
* Galerie d'images du lieu, adresse, coordonnées GPS, note globale calculée.
* Bouton d'action direct : *"Itinéraire"* (lancement GPS) et *"Appeler"*.
* Liste des avis voyageurs avec affichage des étoiles et de l'indicateur de sécurité.
* Formulaire d'ajout d'avis avec note de 1 à 5 étoiles et commentaire textuel.

### 7. `SosScreen` & `SpecificEmergencyScreens`
* Sélection du corps d'urgence : Police Secours (17), Protection Civile / Pompiers (198), SAMU (190), Garde Nationale (193).
* Bouton d'appel direct natif via `url_launcher`.
* Bouton d'activation du **Mode Silencieux / Tchat Discret**.
* Module de signalement d'accident avec prise de vue caméra / galerie.
* Affichage du retour de l'analyse multimodale Gemini avec certitude statistique et boutons interactifs *"✨ Rédiger avec IA"* et *"✨ Ré-analyser"*.

### 8. `FamilyContactsSheet` & `SecurityHubScreen`
* Gestion de la liste des proches à avertir par SMS d'urgence.
* Activation du partage de position en temps réel.
* Définition de "Zones de Sécurité" (Safe Zones).

### 9. `TravelJournalsScreen` & `JournalDetailScreen`
* Carnet de voyage illustré sous forme de timeline chronologique.
* Visionneuse plein écran des photos souvenirs enregistrées.
* Récit de voyage avec géolocalisation de l'étape et météo du jour.

### 10. `ItineraryPlannerScreen` & `MyItinerariesScreen`
* Saisie de points de passage multiples.
* Tracé de l'itinéraire sur la carte avec estimation kilométrique et temporelle OSRM.
* Sauvegarde locale et serveur des itinéraires favoris.

---

## 🏗️ Architecture Technique & Micro-Services

```text
+-----------------------------------------------------------------------------------+
|                        APPLICATION FLUTTER (iOS / Android / Web)                  |
|  - UI Material Design 3, Thème unifié SafeTrip Blue (#1E60F8), Status Bar claire |
|  - 5 Onglets : Accueil, Exploration & Lieux, Bouton Central SOS, Journal, Profil   |
|  - Base locale SQFlite pour le fonctionnement hors-ligne (Offline First)          |
+-----------------------------------------------------------------------------------+
                                        |
                             HTTPS / JSON REST APIs
                                        v
+-----------------------------------------------------------------------------------+
|                               MICRO-SERVICES NODE.JS                              |
|  +---------------------------------+  +----------------------------------------+  |
|  | Backend Principal (Port 3000)   |  | Backend Module 2 (Port 8081)           |  |
|  | - Authentification & Profil     |  | - Lieux réels de Tunisie               |  |
|  | - Alertes SOS & Contacts        |  | - Calcul géodésique (Haversine)        |  |
|  | - IA Vision & Chat (Gemini 3)   |  | - Avis & Notes de sécurité             |  |
|  | - Nodemailer SMTP (Forgot Pass) |  |                                        |  |
|  +---------------------------------+  +----------------------------------------+  |
|  +-----------------------------------------------------------------------------+  |
|  | Backend Module 4 (Port 8083) : Itinéraires OSRM, Souvenirs & Journal Photo  |  |
|  +-----------------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------------+
                                        |
                            Pool de Connexions 'pg'
                                        v
+-----------------------------------------------------------------------------------+
|                     BASE DE DONNÉES RELATIONNELLE POSTGRESQL                      |
|  - Serveur PostgreSQL 15+ sur PC (Port 5432)                                      |
|  - Bases : `safetrip_db` & `safetrip_module2`                                      |
|  - Horloge interne atomique (NOW()) pour la synchronisation temporelle            |
+-----------------------------------------------------------------------------------+
```

---

## 🗄️ Règle Absolue de Base de Données (PostgreSQL vs SQFlite)

> [!IMPORTANT]
> **Directive d'Architecture Stricte :**
> - **Sur le PC (Serveur Backend) :** Utilisation **exclusive de PostgreSQL** (port 5432). Aucun fichier ni moteur SQLite n'est exécuté sur le backend Node.js.
> - **Sur le Smartphone (Application Mobile) :** Utilisation de **SQFlite** exclusivement en tant que base embarquée pour le cache local, permettant aux voyageurs d'accéder aux numéros d'urgence et aux favoris même en zone blanche sans réseau.

---

## 📁 Structure Détaillée du Répertoire

```text
PI_Rania-render/
├── backend/                    # Backend Principal (Port 3000)
│   ├── database.js             # Couche PostgreSQL (users, resets, incidents, sos)
│   ├── server.js               # API Auth, SOS, IA Gemini, Nodemailer SMTP
│   ├── .env                    # Secrets JWT, clés Gemini, credentials SMTP
│   └── package.json
│
├── backend-module2/            # Backend Module 2 : Exploration & Lieux (Port 8081)
│   ├── db.js                   # Connexion PostgreSQL & migration auto des tables
│   ├── server.js               # API Lieux, Avis, Géolocalisation Haversine
│   ├── schema.sql              # Schéma SQL des lieux de Tunisie
│   └── .env
│
├── backend-module4/            # Backend Module 4 : Expérience & Journal (Port 8083)
│   ├── database.js             # Schéma PostgreSQL pour itinéraires et carnets
│   ├── server.js               # API Itinéraires, Journal, Upload Multer
│   ├── geminiService.js        # Recommandations personnalisées IA
│   ├── osrmService.js          # Service de routage routier OSRM
│   └── uploads/memories/       # Stockage des photos de voyage
│
├── frontend/                   # Application Mobile Flutter
│   ├── lib/
│   │   ├── main.dart           # Point d'entrée, Thème global, Routes nommées
│   │   ├── api_service.dart    # Service d'appels API centralisé
│   │   ├── auth_service.dart   # Gestion de la session JWT et stockage local
│   │   ├── sos_service.dart    # Gestion des urgences et de l'IA vision
│   │   ├── config/
│   │   │   └── api_config.dart # Détection dynamique IP Wifi/LAN du PC
│   │   ├── models/             # Modèles de données (User, Place, Review, etc.)
│   │   ├── modules/
│   │   │   └── exploration/    # Écrans et widgets de la carte et des lieux
│   │   ├── screens/
│   │   │   ├── auth/           # Login, Inscription, Forgot Password
│   │   │   ├── sos/            # Écrans SOS, rapport d'accident IA, contacts
│   │   │   ├── security/       # Hub de sécurité, suivi de position
│   │   │   ├── dashboard_screen.dart # Écran d'accueil principal
│   │   │   └── ...
│   │   └── widgets/            # Composants réutilisables (BottomNav, Cards)
│   └── pubspec.yaml            # Dépendances Flutter
│
├── start_all_backends.bat      # Script Windows pour démarrer tous les backends
└── README.md                   # Documentation officielle du dépôt
```

---

## 🚀 Guide d'Installation & Démarrage Pas à Pas

### 1. Prérequis
- [Node.js](https://nodejs.org/) (v18+)
- [PostgreSQL](https://www.postgresql.org/) (Postgres.app sur macOS ou service PostgreSQL sur Windows/Linux)
- [Flutter SDK](https://docs.flutter.dev/get-started/install) (v3.19+)
- Google Chrome ou Émulateur Android / Téléphone Physique

### 2. Initialisation des Bases PostgreSQL
Exécutez dans votre terminal PostgreSQL (`psql`) :
```sql
CREATE DATABASE safetrip_db;
CREATE DATABASE safetrip_module2;
```

### 3. Fichiers de Configuration (.env)

#### `backend/.env` :
```env
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/safetrip_db
JWT_SECRET=safetrip-secret-key-change-in-production-2024
GEMINI_API_KEY=votre_cle_api_gemini
GMAIL_USER=votre_adresse@gmail.com
GMAIL_PASS=votre_mot_de_passe_application_google
```

#### `backend-module2/.env` :
```env
PORT=8081
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=safetrip_module2
```

#### `backend-module4/.env` :
```env
PORT=8083
DATABASE_URL=postgres://postgres:postgres@localhost:5432/safetrip_db
JWT_SECRET=safetrip-secret-key-change-in-production-2024
GEMINI_API_KEY=votre_cle_api_gemini
```

### 4. Démarrage des Services
```bash
# Lancement Backend Principal (Port 3000)
cd backend && npm install && node server.js

# Lancement Module 2 Exploration (Port 8081)
cd backend-module2 && npm install && node server.js

# Lancement Module 4 Expérience (Port 8083)
cd backend-module4 && npm install && node server.js
```

### 5. Démarrage de l'Application Mobile
```bash
cd frontend
flutter pub get

# Sur Chrome Web :
flutter run -d chrome

# Sur smartphone Android physique ou émulateur :
flutter run
```

---

## 📡 Référentiel Exhaustif des Endpoints API

### 🔐 Authentification & Profil (Port 3000)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Inscription nouvel utilisateur |
| `POST` | `/api/auth/login` | Connexion avec email et mot de passe (retourne JWT) |
| `POST` | `/api/auth/google` | Connexion sociale via ID Token Google |
| `POST` | `/api/auth/facebook` | Connexion sociale via Access Token Facebook |
| `POST` | `/api/auth/forgot-password` | Envoi d'un code de vérification à 6 chiffres par email |
| `POST` | `/api/auth/reset-password` | Réinitialisation du mot de passe avec code validé |
| `GET` | `/api/auth/me` | Informations du voyageur connecté |
| `GET` | `/api/user/profile` | Profil complet de l'utilisateur |
| `PUT` | `/api/user/profile` | Mise à jour des informations personnelles |
| `POST` | `/api/user/avatar` | Téléversement de l'avatar profil |

### 🚨 SOS & Urgences IA (Port 3000)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `POST` | `/api/sos/alert` | Déclenchement d'une alerte SOS géolocalisée |
| `POST` | `/api/sos/incident` | Signalement d'un incident avec photo |
| `POST` | `/api/ai/vision-analyze` | Analyse multimodale d'accident avec Google Gemini 3 Flash Preview |
| `POST` | `/api/ai/chat` | Chatbot IA d'assistance sécuritaire en direct |
| `GET` | `/api/user/contacts` | Liste des contacts d'urgence de confiance |
| `POST` | `/api/user/contacts` | Ajout d'un contact d'urgence |

### 📍 Exploration & Lieux (Port 8081)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/places` | Liste des lieux avec filtres (`?type=&query=&lat=&lng=&radius=`) |
| `GET` | `/api/places/:id` | Détails d'un lieu et distance géodésique Haversine |
| `POST` | `/api/places` | Ajout d'un nouveau lieu dans PostgreSQL |
| `PUT` | `/api/places/:id` | Modification d'un lieu existant |
| `DELETE` | `/api/places/:id` | Suppression d'un lieu |
| `GET` | `/api/places/types` | Liste des catégories certifiées |
| `GET` | `/api/places/:id/reviews` | Liste des avis et notes de sécurité d'un lieu |
| `POST` | `/api/places/:id/reviews` | Publication d'un avis voyageur (recalcule la note globale) |

### 🧭 Itinéraires & Journal de Voyage (Port 8083)
| Méthode | Route | Description |
| :--- | :--- | :--- |
| `GET` | `/api/itineraries` | Liste des itinéraires sauvegardés |
| `POST` | `/api/itineraries/plan` | Calcul d'un itinéraire optimal avec OSRM |
| `GET` | `/api/journals` | Entrées du journal de voyage |
| `POST` | `/api/journals` | Ajout d'un souvenir avec téléversement de photos (Multer) |
| `DELETE` | `/api/journals/:id` | Suppression d'un souvenir de voyage |

---

## 📱 Configuration Réseau Multi-Appareils (`api_config.dart`)

Le fichier [`frontend/lib/config/api_config.dart`](file:///Users/dhia/Downloads/PI_Rania-render/frontend/lib/config/api_config.dart) intègre une logique intelligente de sélection d'adresse IP :
- **Web :** Connexion automatique sur `localhost`.
- **Émulateur Android :** Connexion transparente via la passerelle `10.0.2.2`.
- **Téléphone Physique :** Détection automatique dynamique de l'IP active de votre PC sur le réseau Wi-Fi local ou en partage de connexion 4G. L'utilisateur peut également renseigner manuellement l'IP depuis l'application sans recompiler le projet.

---

## 🎨 Charte Graphique & UI Standards

L'interface de SafeTrip a été conçue selon les principes de clarté, de modernité et de haute lisibilité en situation de mobilité :
* **Couleur Primaire :** Bleu SafeTrip `#1E60F8` (sentiment de sécurité et de confiance).
* **Couleur Sombre :** Slate `#0F172A` (pour un contraste maximal des textes et titres).
* **Couleur Succès :** Émeraude `#10B981`.
* **Couleur Urgence :** Rouge Alerte `#EF4444`.
* **Status Bar & AppBar unifiées :** Barre d'état transparente avec icônes sombres (`Brightness.dark`) pour une intégration native et professionnelle sur tous les téléphones Android et iOS.

---

## 👥 Équipe de Développement

Projet développé avec passion dans le cadre du projet académique & applicatif **SafeTrip (5SAE5)**.

* **Auteurs :** Équipe Projet SafeTrip
* **Version Actuelle :** 3.3 (Production Ready)
* **Dernière Mise à Jour :** Novembre 2026
