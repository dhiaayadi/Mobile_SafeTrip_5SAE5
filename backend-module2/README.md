# SafeTrip Backend - Spring Boot avec SQLite (safetrip.db)

Backend REST API pour l'application SafeTrip (Lieux sûrs, urgences, pharmacies 24/7, avis et évaluations sécurité voyageurs).

## Base de données : SQLite (`safetrip.db`)
- Les données sont stockées dans le fichier local **`safetrip.db`** situé à la racine du projet backend.
- Vous pouvez ouvrir ce fichier à tout moment sur **[https://sqliteviewer.app](https://sqliteviewer.app)** pour visualiser vos tables et vos données (comme dans le projet de votre collègue).
- **Vos tables** :
  - `places` : Tous les lieux (nom, type, coordonnées GPS, adresse, note, horaires, contact, etc.)
  - `reviews` : Tous les avis et retours de sécurité voyageurs
- Les tables d'authentification (`users`, `sessions`, etc.) de votre collègue restent entièrement préservées si vous fusionnez le même fichier `safetrip.db`.

---

## Comment lancer le projet dans IntelliJ IDEA
1. Cliquez sur le bouton rouge **Stop 🟥** (pour arrêter l'ancienne session).
2. Faites un clic droit sur le fichier `pom.xml` > **Maven** > **Reload project** (pour télécharger le driver `sqlite-jdbc`).
3. Cliquez sur **Run ▶** sur `SafeTripApplication.java`.
4. Au démarrage, Spring Boot crée automatiquement le fichier **`safetrip.db`** et y insère les 9 lieux et avis.

---

## Comment visualiser vos données avec SQLite Viewer
1. Ouvrez votre navigateur sur **[https://sqliteviewer.app](https://sqliteviewer.app)**
2. Cliquez sur le bouton **"Open File"** en haut à gauche.
3. Sélectionnez le fichier **`C:\Users\hp\Desktop\safe_trip_backend\safetrip.db`**.
4. Vous verrez vos tables `places` et `reviews` avec toutes leurs lignes !

---

## Endpoints REST
- Base URL : `http://localhost:8080/api/places`
- Swagger UI : `http://localhost:8080/swagger-ui.html`