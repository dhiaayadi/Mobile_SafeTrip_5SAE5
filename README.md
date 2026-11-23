# Mobile_SafeTrip_5SAE5
En-tête & Badges Officiels :

Badges dynamiques pour Flutter 3.x, Dart, Node.js 18+, Express, PostgreSQL 15+, Google Gemini 3 Flash Preview et Licence MIT.
Accroche et présentation de la proposition de valeur de SafeTrip.

Détail des 4 Modules Applicatifs :

Module 1 : Authentification & Sécurité : Inscription/Connexion JWT, Google Sign-In, Facebook Login, flux Forgot Password résilient avec Nodemailer et PostgreSQL NOW() + INTERVAL '15 minutes', profil voyageur et contacts de confiance.
Module 2 : Exploration & Lieux Réels (Port 8081) : Gestion des lieux de Tunisie (hôtels, cliniques, pharmacies, restaurants), calcul géodésique de distance en temps réel (Haversine), recherche et filtrage, avis et niveau de sécurité ressenti.
Module 3 : Urgences SOS & IA Multimodale (Port 3000) : Bouton d'urgence instantané avec coordonnées GPS, analyse d'accidents par vision IA (Google Gemini 3 Flash Preview), rédaction automatique des rapports d'intervention avec les boutons d'action ("✨ Rédiger avec IA" et "✨ Ré-analyser"), mode discret silencieux, chatbot d'assistance 24/7.
Module 4 : Expérience & Itinéraires (Port 8083) : Planificateur d'itinéraires intelligents (OSRM), journal de voyage avec photos (Multer), recommandations touristiques personnalisées par IA.

Architecture Technique & Schéma Global :

Diagramme ASCII clair montrant les relations entre l'application mobile Flutter, les 3 micro-services Node.js et PostgreSQL.

Règle Stricte de Base de Données (PostgreSQL & SQFlite) :

Mention claire et explicite : PostgreSQL sur PC (Port 5432) comme unique source de vérité (strictement aucun SQLite côté serveur), et SQFlite réservé à l'application mobile pour le cache hors-ligne (Offline First).

Arborescence Complète du Projet (Folder Tree) :

Description détaillée de chaque dossier (backend/, backend-module2/, backend-module4/, frontend/, etc.).

Guide Pas à Pas d'Installation et de Démarrage :

Prérequis, création des bases PostgreSQL (safetrip_db et safetrip_module2), configuration des fichiers .env, démarrage automatique via start_all_backends.bat ou manuel, et commandes Flutter.

Référentiel des Endpoints API :

Tableaux organisés par module avec méthode HTTP, route et description.

Configuration Réseau Multi-Appareils (api_config.dart) :

Explication de la détection automatique de l'IP du PC en Wi-Fi pour les tests sur téléphone Android physique, émulateur (10.0.2.2) et Web (localhost).

Charte Graphique & UI :

Codes couleurs SafeTrip (#1E60F8, #0F172A, #10B981, #EF4444) et harmonisation de la barre d'état.
