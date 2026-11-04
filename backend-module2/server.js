// ===================================================================
// SafeTrip Module 2 - Exploration & Assistance
// Serveur Node.js (Express) & PostgreSQL - Port 8081
// ===================================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { pool, initDB, toPlaceDto, toReviewDto, calculateDistanceKm } = require('./db');

const app = express();
const PORT = process.env.PORT || 8081;

// Middlewares
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Types disponibles
const AVAILABLE_TYPES = ['hotel', 'restaurant', 'pharmacie', 'hopital', 'commissariat', 'site_touristique', 'commerce'];

// ===================================================================
// ROUTES API - LIEUX (PLACES)
// ===================================================================

/**
 * GET /api/places/types
 * Liste des catégories de lieux
 */
app.get('/api/places/types', (req, res) => {
    res.json(AVAILABLE_TYPES);
});

/**
 * GET /api/places
 * Recherche et filtrage des lieux avec calcul de distance GPS
 */
app.get('/api/places', async (req, res) => {
    try {
        const { type, query, lat, lng, radius } = req.query;

        let sql = `SELECT * FROM places WHERE 1=1`;
        const params = [];
        let pIndex = 1;

        // Filtrage par type
        if (type && type.trim() !== '' && type.toLowerCase() !== 'all') {
            sql += ` AND LOWER(type) = LOWER($${pIndex++})`;
            params.push(type.trim());
        }

        // Filtrage par mot-clé (nom, adresse, description)
        if (query && query.trim() !== '') {
            const q = `%${query.trim()}%`;
            sql += ` AND (name ILIKE $${pIndex} OR address ILIKE $${pIndex} OR description ILIKE $${pIndex})`;
            params.push(q);
            pIndex++;
        }

        sql += ` ORDER BY id ASC`;

        const result = await pool.query(sql, params);

        const userLat = lat ? parseFloat(lat) : null;
        const userLng = lng ? parseFloat(lng) : null;
        const radiusKm = radius ? parseFloat(radius) : null;

        let places = result.rows.map((row) => toPlaceDto(row, userLat, userLng));

        // Filtrage par rayon si GPS et radius fournis
        if (userLat != null && userLng != null && radiusKm != null && radiusKm > 0) {
            places = places.filter((p) => p.distance <= radiusKm);
        }

        // Tri par distance croissante si GPS fourni
        if (userLat != null && userLng != null) {
            places.sort((a, b) => a.distance - b.distance);
        }

        res.json(places);
    } catch (err) {
        console.error('Erreur GET /api/places :', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des lieux', details: err.message });
    }
});

/**
 * GET /api/places/:id
 * Obtenir un lieu par son identifiant
 */
app.get('/api/places/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { lat, lng } = req.query;

        const result = await pool.query(`SELECT * FROM places WHERE id = $1`, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: `Lieu non trouvé avec l'id: ${id}` });
        }

        const userLat = lat ? parseFloat(lat) : null;
        const userLng = lng ? parseFloat(lng) : null;

        res.json(toPlaceDto(result.rows[0], userLat, userLng));
    } catch (err) {
        console.error(`Erreur GET /api/places/${req.params.id} :`, err.message);
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
});

/**
 * POST /api/places
 * Créer un nouveau lieu
 */
app.post('/api/places', async (req, res) => {
    try {
        const { name, type, address, latitude, longitude, phoneNumber, phone, openingHours, description, imageUrl, isOpen } = req.body;

        if (!name || !type || !address || latitude == null || longitude == null) {
            return res.status(400).json({ error: 'Champs obligatoires manquants (name, type, address, latitude, longitude)' });
        }

        const result = await pool.query(
            `INSERT INTO places (name, type, address, latitude, longitude, rating, reviews_count, phone_number, opening_hours, description, image_url, is_open)
             VALUES ($1, $2, $3, $4, $5, 5.0, 0, $6, $7, $8, $9, $10)
             RETURNING *;`,
            [
                name,
                type.toLowerCase(),
                address,
                parseFloat(latitude),
                parseFloat(longitude),
                phoneNumber || phone || null,
                openingHours || null,
                description || null,
                imageUrl || null,
                isOpen !== false,
            ]
        );

        res.status(201).json(toPlaceDto(result.rows[0]));
    } catch (err) {
        console.error('Erreur POST /api/places :', err.message);
        res.status(500).json({ error: 'Erreur lors de la création du lieu', details: err.message });
    }
});

/**
 * PUT /api/places/:id
 * Mettre à jour un lieu existant
 */
app.put('/api/places/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, type, address, latitude, longitude, phoneNumber, phone, openingHours, description, imageUrl, isOpen } = req.body;

        const checkRes = await pool.query(`SELECT * FROM places WHERE id = $1`, [id]);
        if (checkRes.rows.length === 0) {
            return res.status(404).json({ error: `Lieu non trouvé avec l'id: ${id}` });
        }

        const existing = checkRes.rows[0];

        const updatedRes = await pool.query(
            `UPDATE places
             SET name = $1, type = $2, address = $3, latitude = $4, longitude = $5,
                 phone_number = $6, opening_hours = $7, description = $8, image_url = $9,
                 is_open = $10, updated_at = CURRENT_TIMESTAMP
             WHERE id = $11
             RETURNING *;`,
            [
                name !== undefined ? name : existing.name,
                type !== undefined ? type.toLowerCase() : existing.type,
                address !== undefined ? address : existing.address,
                latitude !== undefined ? parseFloat(latitude) : existing.latitude,
                longitude !== undefined ? parseFloat(longitude) : existing.longitude,
                phoneNumber || phone || existing.phone_number,
                openingHours !== undefined ? openingHours : existing.opening_hours,
                description !== undefined ? description : existing.description,
                imageUrl !== undefined ? imageUrl : existing.image_url,
                isOpen !== undefined ? isOpen : existing.is_open,
                id,
            ]
        );

        res.json(toPlaceDto(updatedRes.rows[0]));
    } catch (err) {
        console.error(`Erreur PUT /api/places/${req.params.id} :`, err.message);
        res.status(500).json({ error: 'Erreur lors de la mise à jour', details: err.message });
    }
});

/**
 * DELETE /api/places/:id
 * Supprimer un lieu
 */
app.delete('/api/places/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`DELETE FROM places WHERE id = $1 RETURNING id`, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: `Lieu non trouvé avec l'id: ${id}` });
        }

        res.status(200).json({ success: true, message: `Lieu ${id} supprimé avec succès` });
    } catch (err) {
        console.error(`Erreur DELETE /api/places/${req.params.id} :`, err.message);
        res.status(500).json({ error: 'Erreur lors de la suppression', details: err.message });
    }
});

// ===================================================================
// ROUTES API - AVIS & SÉCURITÉ (REVIEWS)
// ===================================================================

/**
 * GET /api/places/:placeId/reviews
 * Liste des avis pour un lieu donné
 */
app.get('/api/places/:placeId/reviews', async (req, res) => {
    try {
        const { placeId } = req.params;

        const result = await pool.query(
            `SELECT * FROM reviews WHERE place_id = $1 ORDER BY created_at DESC`,
            [placeId]
        );

        res.json(result.rows.map(toReviewDto));
    } catch (err) {
        console.error(`Erreur GET /api/places/${req.params.placeId}/reviews :`, err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des avis', details: err.message });
    }
});

/**
 * POST /api/places/:placeId/reviews
 * Ajouter ou modifier un avis (un avis unique par utilisateur et par lieu)
 * et mettre à jour la note moyenne et le nombre d'avis du lieu
 */
app.post('/api/places/:placeId/reviews', async (req, res) => {
    try {
        const { placeId } = req.params;
        const { userId, authorName, rating, safetyLevel, visitDate, comment, recommends, isVerified } = req.body;

        // Vérifier l'existence du lieu
        const placeCheck = await pool.query(`SELECT id FROM places WHERE id = $1`, [placeId]);
        if (placeCheck.rows.length === 0) {
            return res.status(404).json({ error: `Lieu non trouvé avec l'id: ${placeId}` });
        }

        const effectiveUserId = (userId && String(userId).trim().length > 0) 
            ? String(userId).trim() 
            : (authorName ? `user_${String(authorName).trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}` : 'user_1');

        const insertRes = await pool.query(
            `INSERT INTO reviews (place_id, user_id, author_name, rating, safety_level, visit_date, comment, recommends, is_verified, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
             ON CONFLICT (place_id, user_id)
             DO UPDATE SET
                rating = EXCLUDED.rating,
                comment = EXCLUDED.comment,
                safety_level = EXCLUDED.safety_level,
                author_name = EXCLUDED.author_name,
                visit_date = EXCLUDED.visit_date,
                recommends = EXCLUDED.recommends,
                is_verified = EXCLUDED.is_verified,
                created_at = NOW()
             RETURNING *;`,
            [
                placeId,
                effectiveUserId,
                authorName || 'Voyageur SafeTrip',
                parseFloat(rating != null ? rating : 5.0),
                safetyLevel || 'tres_sur',
                visitDate ? new Date(visitDate) : new Date(),
                comment || '',
                recommends !== false,
                isVerified === true || isVerified === 'true',
            ]
        );

        // Recalculer le rating moyen et le total des avis
        const statsRes = await pool.query(
            `SELECT COUNT(*)::int AS total, COALESCE(AVG(rating), 0.0) AS avg_rating
             FROM reviews WHERE place_id = $1;`,
            [placeId]
        );

        const total = statsRes.rows[0].total;
        const avg = total > 0 ? Math.round(parseFloat(statsRes.rows[0].avg_rating) * 10) / 10 : 0.0;

        await pool.query(
            `UPDATE places SET reviews_count = $1, rating = $2 WHERE id = $3;`,
            [total, avg, placeId]
        );

        res.status(201).json(toReviewDto(insertRes.rows[0]));
    } catch (err) {
        console.error(`Erreur POST /api/places/${req.params.placeId}/reviews :`, err.message);
        res.status(500).json({ error: 'Erreur lors de l\'ajout de l\'avis', details: err.message });
    }
});

/**
 * GET /api/reviews
 * Liste globale de tous les avis
 */
app.get('/api/reviews', async (req, res) => {
    try {
        const result = await pool.query(`SELECT * FROM reviews ORDER BY created_at DESC;`);
        res.json(result.rows.map(toReviewDto));
    } catch (err) {
        console.error('Erreur GET /api/reviews :', err.message);
        res.status(500).json({ error: 'Erreur serveur', details: err.message });
    }
});

/**
 * GET /health ou GET /
 * Vérification de santé de l'API
 */
app.get(['/', '/health'], async (req, res) => {
    let dbStatus = 'disconnected';
    try {
        await pool.query('SELECT 1');
        dbStatus = 'connected';
    } catch (_) {}

    res.json({
        service: 'SafeTrip Module 2 - Exploration & Assistance',
        technology: 'Node.js / Express + PostgreSQL',
        port: PORT,
        database: dbStatus,
        status: 'UP',
        timestamp: new Date().toISOString(),
    });
});

// ===================================================================
// DÉMARRAGE DU SERVEUR
// ===================================================================
app.listen(PORT, async () => {
    console.log(`===================================================`);
    console.log(`🚀 SafeTrip Module 2 (Node.js & PostgreSQL)`);
    console.log(`📡 Serveur démarré sur : http://localhost:${PORT}`);
    console.log(`🗺️ API Lieux       : http://localhost:${PORT}/api/places`);
    console.log(`💬 API Avis        : http://localhost:${PORT}/api/reviews`);
    console.log(`===================================================`);

    await initDB();
});

