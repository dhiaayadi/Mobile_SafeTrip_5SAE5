/* ============================================================
   SafeTrip Module 4 - Database Module (PostgreSQL)
   Experience & Personalized Services
   ============================================================ */
require('dotenv').config();
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'safetrip_module4',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

pool.on('error', (err) => {
    console.error('⚠️ Unexpected error on idle PostgreSQL client:', err);
});

// Secondary pool to safetrip_module2 (ensure Gemini insights and place reviews use the same PostgreSQL source)
const module2Pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_MODULE2_NAME || 'safetrip_module2',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000
});

module2Pool.on('error', (err) => {
    console.error('⚠️ Unexpected error on idle PostgreSQL safetrip_module2 client:', err);
});

function toCamelCase(row) {
    if (!row) return null;
    const res = {};
    for (const key of Object.keys(row)) {
        const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        res[camelKey] = row[key];
    }
    return res;
}

async function query(sql, params = []) {
    const res = await pool.query(sql, params);
    return res.rows;
}

async function queryOne(sql, params = []) {
    const rows = await query(sql, params);
    return rows.length > 0 ? rows[0] : null;
}

async function initDatabase() {
    const client = await pool.connect();
    try {
        console.log(`🔌 Connected to PostgreSQL (${process.env.DB_NAME || 'safetrip_module4'} on ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '5432'})`);

        // 0. Users table (for author details and sync from auth backend)
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(255) PRIMARY KEY,
                email VARCHAR(255),
                full_name VARCHAR(255),
                avatar_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
        `);

        // 1. Activities table
        await client.query(`
            CREATE TABLE IF NOT EXISTS activities (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                category VARCHAR(255) NOT NULL,
                location VARCHAR(255),
                latitude DOUBLE PRECISION,
                longitude DOUBLE PRECISION,
                image_url TEXT,
                average_rating DOUBLE PRECISION DEFAULT 0.0,
                total_reviews INTEGER DEFAULT 0,
                tags TEXT DEFAULT '[]',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_activities_category ON activities(category);
            CREATE INDEX IF NOT EXISTS idx_activities_location ON activities(location);
        `);

        // 2. User Preferences table
        await client.query(`
            CREATE TABLE IF NOT EXISTS user_preferences (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) UNIQUE NOT NULL,
                travel_style VARCHAR(255) DEFAULT 'cultural',
                budget_range VARCHAR(255) DEFAULT 'medium',
                preferred_climate VARCHAR(255) DEFAULT 'temperate',
                dietary_restrictions TEXT DEFAULT '[]',
                interests TEXT DEFAULT '[]',
                preferred_languages TEXT DEFAULT '[]',
                accessibility_needs INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_preferences_user ON user_preferences(user_id);
        `);

        // 3. Favorites table (FK -> activities or places)
        await client.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                activity_id VARCHAR(255) NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_user_activity UNIQUE(user_id, activity_id)
            );
            ALTER TABLE favorites DROP CONSTRAINT IF EXISTS favorites_activity_id_fkey;
            CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
            CREATE INDEX IF NOT EXISTS idx_favorites_activity ON favorites(activity_id);
        `);

        // 4. Travel Journals table
        await client.query(`
            CREATE TABLE IF NOT EXISTS travel_journals (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                destination VARCHAR(255),
                start_date VARCHAR(255),
                end_date VARCHAR(255),
                status VARCHAR(255) DEFAULT 'planning',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_journals_user ON travel_journals(user_id);
        `);

        // 5. Memories table (FK -> travel_journals)
        await client.query(`
            CREATE TABLE IF NOT EXISTS memories (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                journal_id VARCHAR(255) NOT NULL REFERENCES travel_journals(id) ON DELETE CASCADE,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                photo_url TEXT,
                location VARCHAR(255),
                latitude DOUBLE PRECISION,
                longitude DOUBLE PRECISION,
                mood VARCHAR(255) DEFAULT 'happy',
                date VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_memories_journal ON memories(journal_id);
            CREATE INDEX IF NOT EXISTS idx_memories_user ON memories(user_id);
        `);

        // 6. Evaluations table (FK -> activities or places)
        await client.query(`
            CREATE TABLE IF NOT EXISTS evaluations (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                user_name VARCHAR(255),
                activity_id VARCHAR(255) NOT NULL,
                rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
                comment TEXT,
                visited_date VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_eval_user_activity UNIQUE(user_id, activity_id)
            );
            ALTER TABLE evaluations DROP CONSTRAINT IF EXISTS evaluations_activity_id_fkey;
            ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS user_name VARCHAR(255);
            ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT false;
            CREATE INDEX IF NOT EXISTS idx_evaluations_activity ON evaluations(activity_id);
            CREATE INDEX IF NOT EXISTS idx_evaluations_user ON evaluations(user_id);
        `);

        // 7. Recommendations table (FK -> activities)
        await client.query(`
            CREATE TABLE IF NOT EXISTS recommendations (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                activity_id VARCHAR(255) NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
                score DOUBLE PRECISION DEFAULT 0.0,
                reason TEXT,
                context_type VARCHAR(255) DEFAULT 'preference',
                is_seen INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_recs_user ON recommendations(user_id);
            CREATE INDEX IF NOT EXISTS idx_recs_score ON recommendations(score DESC);
        `);

        // 8. Suggestions table (FK -> activities)
        await client.query(`
            CREATE TABLE IF NOT EXISTS suggestions (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                activity_id VARCHAR(255) NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
                trigger_type VARCHAR(255) NOT NULL,
                trigger_data TEXT DEFAULT '{}',
                message TEXT,
                is_dismissed INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                expires_at TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_suggestions_user ON suggestions(user_id);
            CREATE INDEX IF NOT EXISTS idx_suggestions_active ON suggestions(user_id, is_dismissed);
        `);

        // 9. Day Plans table (Intelligent Day Planner)
        await client.query(`
            CREATE TABLE IF NOT EXISTS day_plans (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                start_location VARCHAR(255),
                start_latitude DOUBLE PRECISION,
                start_longitude DOUBLE PRECISION,
                start_time VARCHAR(50),
                end_time VARCHAR(50),
                transport_mode VARCHAR(50) DEFAULT 'car',
                total_places INTEGER DEFAULT 0,
                total_distance_km DOUBLE PRECISION DEFAULT 0.0,
                total_duration_minutes INTEGER DEFAULT 0,
                total_travel_minutes INTEGER DEFAULT 0,
                place_ids TEXT[],
                steps JSONB,
                route_polyline JSONB,
                warnings TEXT[],
                status VARCHAR(50) DEFAULT 'Planifié',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_day_plans_user ON day_plans(user_id);
            CREATE INDEX IF NOT EXISTS idx_day_plans_created ON day_plans(created_at DESC);
            ALTER TABLE day_plans ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Planifié';
        `);

        // Seed activities if empty
        const countRes = await client.query('SELECT COUNT(*) FROM activities');
        if (parseInt(countRes.rows[0].count, 10) === 0) {
            await seedActivities(client);
        }

        console.log('✅ PostgreSQL Schema initialized with full relationships');
    } finally {
        client.release();
    }
}

async function seedActivities(client) {
    console.log('🌱 Seeding initial activities in PostgreSQL...');
    const samples = [
        ["Musée du Bardo", "Le plus grand musée archéologique d'Afrique du Nord, célèbre pour ses mosaïques romaines.", "culture", "Tunis", 36.8095, 10.1345, "https://images.unsplash.com/photo-1566073771259-6a8506099945", '["histoire","art","musée"]'],
        ["Médina de Tunis", "Classée patrimoine mondial UNESCO, un dédale de ruelles et de souks traditionnels.", "culture", "Tunis", 36.7986, 10.1710, "https://images.unsplash.com/photo-1539635278303-d4002c07eae3", '["histoire","shopping","tradition"]'],
        ["Amphithéâtre d'El Jem", "L'un des plus grands amphithéâtres romains au monde, classé UNESCO.", "culture", "El Jem", 35.2960, 10.7076, "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9", '["histoire","romain","architecture"]'],
        ["Site archéologique de Carthage", "Ruines antiques de l'empire carthaginois et romain surplombant la mer.", "culture", "Carthage", 36.8528, 10.3233, "https://images.unsplash.com/photo-1504893524553-b855bce32c67", '["histoire","romain","archéologie"]'],
        ["Parc National d'Ichkeul", "Réserve naturelle UNESCO, paradis des oiseaux migrateurs et de la biodiversité.", "nature", "Bizerte", 37.1580, 9.6630, "https://images.unsplash.com/photo-1441974231531-c6227db76b6e", '["nature","oiseaux","lac"]'],
        ["Oasis de Tozeur", "Palmeraie spectaculaire de 1000 hectares au cœur du désert tunisien.", "nature", "Tozeur", 33.9197, 8.1335, "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", '["désert","palmeraie","oasis"]'],
        ["Désert de Douz", "Porte du Sahara, dunes infinies et excursions en dromadaire.", "nature", "Douz", 33.4543, 9.0262, "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", '["désert","sahara","aventure"]'],
        ["Île de Djerba", "Île méditerranéenne aux plages paradisiaques et à la culture berbère.", "beach", "Djerba", 33.8076, 10.8451, "https://images.unsplash.com/photo-1507525428034-b723cf961d3e", '["plage","île","mer"]'],
        ["Plongée à Tabarka", "Spots de plongée exceptionnels avec récifs coralliens et épaves.", "sport", "Tabarka", 36.9542, 8.7580, "https://images.unsplash.com/photo-1544551763-46a013bb70d5", '["plongée","mer","sport"]'],
        ["Randonnée à Aïn Draham", "Forêts de chênes-lièges et sentiers de montagne dans le nord-ouest.", "sport", "Ain Draham", 36.7797, 8.6870, "https://images.unsplash.com/photo-1551632811-561732d1e306", '["randonnée","forêt","montagne"]'],
        ["Kitesurf à Hammamet", "Conditions idéales pour le kitesurf et sports nautiques.", "sport", "Hammamet", 36.4000, 10.6167, "https://images.unsplash.com/photo-1559339352-11d035aa65de", '["kitesurf","sport","mer"]'],
        ["Dar El Jeld", "Restaurant gastronomique dans un palais du 18ème siècle, cuisine tunisienne raffinée.", "restaurant", "Tunis", 36.7992, 10.1707, "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4", '["gastronomie","traditionnel","luxe"]'],
        ["Marché Central de Tunis", "Marché historique débordant de produits frais, épices et spécialités locales.", "food", "Tunis", 36.8008, 10.1800, "https://images.unsplash.com/photo-1488459716781-31db52582fe9", '["food","marché","épices"]'],
        ["Café des Nattes", "Café traditionnel emblématique de Sidi Bou Saïd avec vue panoramique.", "food", "Sidi Bou Said", 36.8687, 10.3470, "https://images.unsplash.com/photo-1445116572660-236099ec97a0", '["café","vue","tradition"]'],
        ["Souk El Attarine", "Souk des parfumeurs dans la médina, essences et artisanat traditionnel.", "shopping", "Tunis", 36.7985, 10.1714, "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a", '["shopping","artisanat","parfum"]'],
        ["Musée de Sousse", "Collection archéologique remarquable avec mosaïques et objets puniques.", "museum", "Sousse", 35.8256, 10.6369, "https://images.unsplash.com/photo-1554907984-15263bfd63bd", '["musée","archéologie","mosaïques"]']
    ];

    for (const [name, desc, cat, loc, lat, lng, img, tags] of samples) {
        await client.query(
            `INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, tags, average_rating, total_reviews)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0.0, 0)
             ON CONFLICT (id) DO NOTHING`,
            [uuidv4(), name, desc, cat, loc, lat, lng, img, tags]
        );
    }
}

// ============================================
// ACTIVITIES OPERATIONS (Full CRUD)
// ============================================

async function getAllActivities() {
    // Connexion automatique au module Gestion des lieux (safetrip_module2.places)
    // Utilise les vrais placeId, sans doublon ni données fictives
    try {
        const res = await module2Pool.query(
            'SELECT id, name, type, description, address, latitude, longitude, rating, reviews_count, image_url, phone_number, opening_hours FROM places ORDER BY name ASC'
        );
        if (res.rows && res.rows.length > 0) {
            return res.rows.map(r => ({
                id: String(r.id),
                name: r.name,
                description: r.description || '',
                category: r.type || 'culture',
                location: r.address || 'Tunisie',
                latitude: r.latitude ? parseFloat(r.latitude) : 0.0,
                longitude: r.longitude ? parseFloat(r.longitude) : 0.0,
                imageUrl: r.image_url,
                averageRating: r.rating ? parseFloat(r.rating) : 0.0,
                totalReviews: r.reviews_count ? parseInt(r.reviews_count, 10) : 0,
                phoneNumber: r.phone_number,
                openingHours: r.opening_hours,
                tags: [r.type || 'lieu']
            }));
        }
    } catch (err) {
        console.warn('⚠️ Impossible de lire les lieux depuis safetrip_module2:', err.message);
    }

    const rows = await query('SELECT * FROM activities ORDER BY name ASC');
    return rows.map(toCamelCase);
}

async function getActivityById(id) {
    if (!id) return null;
    const numId = parseInt(id, 10);
    if (!isNaN(numId)) {
        try {
            const res = await module2Pool.query(
                'SELECT id, name, type, description, address, latitude, longitude, rating, reviews_count, image_url, phone_number, opening_hours FROM places WHERE id = $1',
                [numId]
            );
            if (res.rows && res.rows.length > 0) {
                const r = res.rows[0];
                return {
                    id: String(r.id),
                    name: r.name,
                    description: r.description || '',
                    category: r.type || 'culture',
                    location: r.address || 'Tunisie',
                    latitude: r.latitude ? parseFloat(r.latitude) : 0.0,
                    longitude: r.longitude ? parseFloat(r.longitude) : 0.0,
                    imageUrl: r.image_url,
                    averageRating: r.rating ? parseFloat(r.rating) : 0.0,
                    totalReviews: r.reviews_count ? parseInt(r.reviews_count, 10) : 0,
                    phoneNumber: r.phone_number,
                    openingHours: r.opening_hours,
                    tags: [r.type || 'lieu']
                };
            }
        } catch (_) {}
    }

    const row = await queryOne('SELECT * FROM activities WHERE id = $1', [id]);
    return toCamelCase(row);
}

async function getActivitiesByCategory(category) {
    const rows = await query('SELECT * FROM activities WHERE LOWER(category) = LOWER($1) ORDER BY name ASC', [category]);
    return rows.map(toCamelCase);
}

async function searchActivities(qStr) {
    const q = `%${qStr.toLowerCase()}%`;
    const rows = await query(
        'SELECT * FROM activities WHERE LOWER(name) LIKE $1 OR LOWER(description) LIKE $1 OR LOWER(location) LIKE $1 ORDER BY name ASC',
        [q]
    );
    return rows.map(toCamelCase);
}

async function getActivitiesByLocation(location) {
    const q = `%${location.toLowerCase()}%`;
    const rows = await query('SELECT * FROM activities WHERE LOWER(location) LIKE $1 ORDER BY name ASC', [q]);
    return rows.map(toCamelCase);
}

async function createActivity(data) {
    const id = data.id || uuidv4();
    const row = await queryOne(
        `INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, tags, average_rating, total_reviews)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
            id,
            data.name,
            data.description || null,
            data.category,
            data.location || null,
            data.latitude !== undefined ? data.latitude : null,
            data.longitude !== undefined ? data.longitude : null,
            data.imageUrl || null,
            typeof data.tags === 'string' ? data.tags : JSON.stringify(data.tags || []),
            data.averageRating || 0.0,
            data.totalReviews || 0
        ]
    );
    return toCamelCase(row);
}

async function updateActivity(id, data) {
    const existing = await getActivityById(id);
    if (!existing) throw new Error('Activité non trouvée');

    const name = data.name !== undefined ? data.name : existing.name;
    const description = data.description !== undefined ? data.description : existing.description;
    const category = data.category !== undefined ? data.category : existing.category;
    const location = data.location !== undefined ? data.location : existing.location;
    const latitude = data.latitude !== undefined ? data.latitude : existing.latitude;
    const longitude = data.longitude !== undefined ? data.longitude : existing.longitude;
    const imageUrl = data.imageUrl !== undefined ? data.imageUrl : existing.imageUrl;
    const tags = data.tags !== undefined ? (typeof data.tags === 'string' ? data.tags : JSON.stringify(data.tags)) : existing.tags;

    const row = await queryOne(
        `UPDATE activities SET
            name = $1, description = $2, category = $3, location = $4,
            latitude = $5, longitude = $6, image_url = $7, tags = $8
         WHERE id = $9
         RETURNING *`,
        [name, description, category, location, latitude, longitude, imageUrl, tags, id]
    );
    return toCamelCase(row);
}

async function deleteActivity(id) {
    const existing = await getActivityById(id);
    if (!existing) throw new Error('Activité non trouvée');
    await query('DELETE FROM activities WHERE id = $1', [id]);
    return true;
}

async function updateActivityStats(activityId) {
    const stat = await queryOne(
        'SELECT AVG(rating) as "avgRating", COUNT(*) as "reviewCount" FROM evaluations WHERE activity_id = $1',
        [activityId]
    );
    const avg = (stat && stat.avgRating !== null) ? parseFloat(Number(stat.avgRating).toFixed(1)) : 0.0;
    const cnt = (stat && stat.reviewCount !== null) ? parseInt(stat.reviewCount, 10) : 0;
    await query('UPDATE activities SET average_rating = $1, total_reviews = $2 WHERE id = $3', [avg, cnt, activityId]);
}

// ============================================
// USER PREFERENCES OPERATIONS (CRUD)
// ============================================

async function getPreferencesByUserId(userId) {
    const row = await queryOne('SELECT * FROM user_preferences WHERE user_id = $1', [userId]);
    if (!row) {
        return {
            id: uuidv4(),
            userId,
            travelStyle: 'cultural',
            budgetRange: 'medium',
            preferredClimate: 'temperate',
            dietaryRestrictions: '[]',
            interests: '[]',
            preferredLanguages: '[]',
            accessibilityNeeds: 0
        };
    }
    return toCamelCase(row);
}

async function savePreferences(userId, data) {
    const travelStyle = data.travelStyle || 'cultural';
    const budgetRange = data.budgetRange || 'medium';
    const preferredClimate = data.preferredClimate || 'temperate';
    const dietaryRestrictions = data.dietaryRestrictions || '[]';
    const interests = data.interests || '[]';
    const preferredLanguages = data.preferredLanguages || '[]';
    const accessibilityNeeds = data.accessibilityNeeds || 0;
    const id = uuidv4();

    const row = await queryOne(
        `INSERT INTO user_preferences (
            id, user_id, travel_style, budget_range, preferred_climate,
            dietary_restrictions, interests, preferred_languages, accessibility_needs
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (user_id) DO UPDATE SET
            travel_style = EXCLUDED.travel_style,
            budget_range = EXCLUDED.budget_range,
            preferred_climate = EXCLUDED.preferred_climate,
            dietary_restrictions = EXCLUDED.dietary_restrictions,
            interests = EXCLUDED.interests,
            preferred_languages = EXCLUDED.preferred_languages,
            accessibility_needs = EXCLUDED.accessibility_needs,
            updated_at = CURRENT_TIMESTAMP
         RETURNING *`,
        [id, userId, travelStyle, budgetRange, preferredClimate, dietaryRestrictions, interests, preferredLanguages, accessibilityNeeds]
    );
    return toCamelCase(row);
}

// ============================================
// FAVORITES OPERATIONS (CRUD)
// ============================================

async function getFavoritesByUserId(userId) {
    const rows = await query(
        `SELECT f.*, 
                a.name as act_name, a.description as act_description, a.category as act_category,
                a.location as act_location, a.latitude as act_latitude, a.longitude as act_longitude,
                a.image_url as act_image_url, a.average_rating as act_average_rating,
                a.total_reviews as act_total_reviews, a.tags as act_tags
         FROM favorites f
         LEFT JOIN activities a ON f.activity_id = a.id
         WHERE f.user_id = $1
         ORDER BY f.created_at DESC`,
        [userId]
    );

    return rows.map(r => {
        const item = toCamelCase({
            id: r.id,
            user_id: r.user_id,
            activity_id: r.activity_id,
            notes: r.notes,
            created_at: r.created_at
        });
        if (r.act_name) {
            item.activity = toCamelCase({
                id: r.activity_id,
                name: r.act_name,
                description: r.act_description,
                category: r.act_category,
                location: r.act_location,
                latitude: r.act_latitude,
                longitude: r.act_longitude,
                image_url: r.act_image_url,
                average_rating: r.act_average_rating,
                total_reviews: r.act_total_reviews,
                tags: r.act_tags
            });
        }
        return item;
    });
}

async function ensureActivityExists(activityId, meta = {}) {
    if (!activityId) return;
    try {
        const existing = await queryOne('SELECT id FROM activities WHERE id = $1', [activityId]);
        if (!existing) {
            await query(
                `INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, average_rating, total_reviews)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0.0, 0)
                 ON CONFLICT (id) DO NOTHING`,
                [
                    activityId,
                    meta.name || meta.title || `Lieu #${activityId}`,
                    meta.description || null,
                    meta.category || meta.type || 'place',
                    meta.location || meta.address || 'Tunisie',
                    meta.latitude !== undefined ? meta.latitude : null,
                    meta.longitude !== undefined ? meta.longitude : null,
                    meta.imageUrl || meta.image_url || null
                ]
            );
        }
    } catch (err) {
        console.warn('ensureActivityExists note:', err.message);
    }
}

async function addFavorite(userId, activityId, notes = null, meta = {}) {
    await ensureActivityExists(activityId, meta);
    const existing = await queryOne('SELECT id FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    if (existing) {
        throw new Error('Cette activité est déjà dans vos favoris');
    }
    const id = uuidv4();
    const row = await queryOne(
        'INSERT INTO favorites (id, user_id, activity_id, notes) VALUES ($1, $2, $3, $4) RETURNING *',
        [id, userId, activityId, notes]
    );
    const item = toCamelCase(row);
    item.activity = await getActivityById(activityId);
    return item;
}

async function removeFavorite(userId, favoriteId) {
    const fav = await queryOne('SELECT * FROM favorites WHERE id = $1', [favoriteId]);
    if (!fav) throw new Error('Favori non trouvé');
    if (fav.user_id !== userId) throw new Error('Non autorisé');

    await query('DELETE FROM favorites WHERE id = $1', [favoriteId]);
    return true;
}

async function removeFavoriteByActivityId(userId, activityId) {
    await query('DELETE FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    return true;
}

async function isFavorite(userId, activityId) {
    const existing = await queryOne('SELECT id FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    return !!existing;
}

// ============================================
// TRAVEL JOURNALS OPERATIONS (CRUD)
// ============================================

async function getJournalsByUserId(userId) {
    const rows = await query('SELECT * FROM travel_journals WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
    return rows.map(toCamelCase);
}

async function getJournalById(id, userId) {
    const row = await queryOne('SELECT * FROM travel_journals WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!row) throw new Error('Carnet de voyage non trouvé');
    return toCamelCase(row);
}

async function createJournal(userId, data) {
    const id = uuidv4();
    const row = await queryOne(
        `INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [id, userId, data.title, data.destination || null, data.startDate || null, data.endDate || null, data.status || 'planning', data.notes || null]
    );
    return toCamelCase(row);
}

async function updateJournal(id, userId, data) {
    const existing = await getJournalById(id, userId);
    const title = data.title !== undefined ? data.title : existing.title;
    const destination = data.destination !== undefined ? data.destination : existing.destination;
    const startDate = data.startDate !== undefined ? data.startDate : existing.startDate;
    const endDate = data.endDate !== undefined ? data.endDate : existing.endDate;
    const status = data.status !== undefined ? data.status : existing.status;
    const notes = data.notes !== undefined ? data.notes : existing.notes;

    const row = await queryOne(
        `UPDATE travel_journals SET
            title = $1, destination = $2, start_date = $3, end_date = $4, status = $5, notes = $6, updated_at = CURRENT_TIMESTAMP
         WHERE id = $7 AND user_id = $8
         RETURNING *`,
        [title, destination, startDate, endDate, status, notes, id, userId]
    );
    return toCamelCase(row);
}

async function deleteJournal(id, userId) {
    await getJournalById(id, userId); // check exists & ownership
    await query('DELETE FROM travel_journals WHERE id = $1 AND user_id = $2', [id, userId]);
    return true;
}

// ============================================
// MEMORIES OPERATIONS (CRUD)
// ============================================

async function getMemoriesByJournalId(journalId, userId) {
    await getJournalById(journalId, userId); // verify ownership
    const rows = await query(
        'SELECT * FROM memories WHERE journal_id = $1 AND user_id = $2 ORDER BY date DESC, created_at DESC',
        [journalId, userId]
    );
    return rows.map(toCamelCase);
}

async function getMemoryById(id, userId) {
    const row = await queryOne('SELECT * FROM memories WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!row) throw new Error('Souvenir non trouvé');
    return toCamelCase(row);
}

async function createMemory(userId, journalId, data) {
    await getJournalById(journalId, userId); // verify ownership
    const id = uuidv4();
    const row = await queryOne(
        `INSERT INTO memories (id, user_id, journal_id, title, description, photo_url, location, latitude, longitude, mood, date)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
            id,
            userId,
            journalId,
            data.title,
            data.description || null,
            data.photoUrl || null,
            data.location || null,
            data.latitude !== undefined ? data.latitude : null,
            data.longitude !== undefined ? data.longitude : null,
            data.mood || 'happy',
            data.date || null
        ]
    );
    return toCamelCase(row);
}

async function updateMemory(id, userId, data) {
    const existing = await getMemoryById(id, userId);
    const title = data.title !== undefined ? data.title : existing.title;
    const description = data.description !== undefined ? data.description : existing.description;
    const photoUrl = data.photoUrl !== undefined ? data.photoUrl : existing.photoUrl;
    const location = data.location !== undefined ? data.location : existing.location;
    const latitude = data.latitude !== undefined ? data.latitude : existing.latitude;
    const longitude = data.longitude !== undefined ? data.longitude : existing.longitude;
    const mood = data.mood !== undefined ? data.mood : existing.mood;
    const date = data.date !== undefined ? data.date : existing.date;

    const row = await queryOne(
        `UPDATE memories SET
            title = $1, description = $2, photo_url = $3, location = $4,
            latitude = $5, longitude = $6, mood = $7, date = $8
         WHERE id = $9 AND user_id = $10
         RETURNING *`,
        [title, description, photoUrl, location, latitude, longitude, mood, date, id, userId]
    );
    return toCamelCase(row);
}

async function deleteMemory(id, userId) {
    await getMemoryById(id, userId);
    await query('DELETE FROM memories WHERE id = $1 AND user_id = $2', [id, userId]);
    return true;
}

// ============================================
// USERS SYNC (Auth Integration)
// ============================================

async function syncUser(user) {
    if (!user || !user.id) return;
    const fullName = user.fullName || user.full_name || user.name || null;
    const email = user.email || null;
    const avatarUrl = user.avatarUrl || user.avatar_url || null;
    await query(
        `INSERT INTO users (id, email, full_name, avatar_url)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE SET
            email = COALESCE(EXCLUDED.email, users.email),
            full_name = COALESCE(EXCLUDED.full_name, users.full_name),
            avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url)`,
        [user.id, email, fullName, avatarUrl]
    );
}

// ============================================
// EVALUATIONS OPERATIONS (CRUD)
// ============================================

async function getEvaluationsByUserId(userId) {
    const rows = await query(
        `SELECT e.*, 
                COALESCE(u.full_name, e.user_name, 'Voyageur') as author_full_name,
                u.avatar_url as user_avatar_url,
                a.name as act_name, a.description as act_description, a.category as act_category,
                a.location as act_location, a.latitude as act_latitude, a.longitude as act_longitude,
                a.image_url as act_image_url, a.average_rating as act_average_rating,
                a.total_reviews as act_total_reviews, a.tags as act_tags
         FROM evaluations e
         LEFT JOIN users u ON e.user_id = u.id
         LEFT JOIN activities a ON e.activity_id = a.id
         WHERE e.user_id = $1
         ORDER BY e.created_at DESC`,
        [userId]
    );

    const list = [];
    for (const r of rows) {
        const item = toCamelCase({
            id: r.id,
            user_id: r.user_id,
            activity_id: r.activity_id,
            rating: r.rating,
            comment: r.comment,
            visited_date: r.visited_date,
            created_at: r.created_at,
            updated_at: r.updated_at
        });
        item.userName = r.author_full_name || 'Voyageur';
        if (r.act_name) {
            item.activity = toCamelCase({
                id: r.activity_id,
                name: r.act_name,
                description: r.act_description,
                category: r.act_category,
                location: r.act_location,
                latitude: r.act_latitude,
                longitude: r.act_longitude,
                image_url: r.act_image_url,
                average_rating: r.act_average_rating,
                total_reviews: r.act_total_reviews,
                tags: r.act_tags
            });
        } else if (r.activity_id) {
            try {
                const act = await getActivityById(r.activity_id);
                if (act) item.activity = act;
            } catch (_) {}
        }
        list.push(item);
    }

    // Include any reviews from module2.reviews if available
    try {
        const m2Res = await module2Pool.query(
            `SELECT r.*, p.name as place_name, p.address as place_address, p.type as place_type,
                    p.latitude as place_latitude, p.longitude as place_longitude, p.image_url as place_image
             FROM reviews r
             LEFT JOIN places p ON r.place_id = p.id
             WHERE r.user_id = $1
             ORDER BY r.created_at DESC`,
            [String(userId)]
        );
        for (const mr of m2Res.rows) {
            const alreadyInList = list.some(it => String(it.activityId) === String(mr.place_id));
            if (!alreadyInList) {
                list.push({
                    id: 'm2_' + mr.id,
                    userId: String(mr.user_id),
                    userName: mr.author_name || 'Voyageur',
                    activityId: String(mr.place_id),
                    rating: parseFloat(mr.rating) || 5,
                    comment: mr.comment || '',
                    visitedDate: mr.created_at ? new Date(mr.created_at).toISOString().split('T')[0] : null,
                    createdAt: mr.created_at,
                    activity: {
                        id: String(mr.place_id),
                        name: mr.place_name || ('Lieu #' + mr.place_id),
                        location: mr.place_address || 'Tunisie',
                        category: mr.place_type || 'culture',
                        latitude: mr.place_latitude ? parseFloat(mr.place_latitude) : 0.0,
                        longitude: mr.place_longitude ? parseFloat(mr.place_longitude) : 0.0,
                        imageUrl: mr.place_image
                    }
                });
            }
        }
    } catch (_) {}

    return list;
}

async function getEvaluationsByActivityId(activityId) {
    const rows = await query(
        `SELECT e.*, 
                COALESCE(u.full_name, e.user_name, 'Voyageur') as author_full_name,
                u.avatar_url as user_avatar_url
         FROM evaluations e
         LEFT JOIN users u ON e.user_id = u.id
         WHERE e.activity_id = $1
         ORDER BY e.created_at DESC`,
        [activityId]
    );
    const act = await getActivityById(activityId);
    return rows.map(r => {
        const item = toCamelCase(r);
        item.userName = r.author_full_name || item.userName || 'Voyageur';
        item.activity = act;
        return item;
    });
}

/**
 * Récupère les avis réels pour un lieu à partir de la source PostgreSQL unifiée.
 * Interroge en priorité safetrip_module2.reviews (source du compteur de lieux),
 * et synchronise avec safetrip_module4.evaluations sans créer de doublon.
 */
async function getReviewsByPlaceId(placeId) {
    if (!placeId) return [];
    const list = [];
    const seenUserIds = new Set();

    // 1. Source primaire PostgreSQL : safetrip_module2.reviews (même source que le compteur des avis)
    const numId = parseInt(placeId, 10);
    if (!isNaN(numId)) {
        try {
            const m2Res = await module2Pool.query(
                `SELECT id, place_id, user_id, author_name, rating, comment, created_at 
                 FROM reviews 
                 WHERE place_id = $1 
                 ORDER BY created_at DESC`,
                [numId]
            );
            for (const r of m2Res.rows) {
                const uid = r.user_id ? String(r.user_id).trim() : null;
                if (uid) seenUserIds.add(uid);
                list.push({
                    id: String(r.id),
                    placeId: String(r.place_id),
                    userId: uid,
                    userName: r.author_name || 'Voyageur',
                    authorName: r.author_name || 'Voyageur',
                    rating: parseFloat(r.rating) || 0,
                    comment: r.comment || '',
                    createdAt: r.created_at
                });
            }
        } catch (err) {
            console.warn('⚠️ Erreur lecture safetrip_module2.reviews:', err.message);
        }
    }

    // 2. Synchronisation avec safetrip_module4.evaluations pour les avis supplémentaires réels
    try {
        const m4Res = await pool.query(
            `SELECT e.*, 
                    COALESCE(u.full_name, e.user_name, 'Voyageur') as author_full_name
             FROM evaluations e
             LEFT JOIN users u ON e.user_id = u.id
             WHERE e.activity_id = $1
             ORDER BY e.created_at DESC`,
            [String(placeId)]
        );
        for (const r of m4Res.rows) {
            const uid = r.user_id ? String(r.user_id).trim() : null;
            if (uid && seenUserIds.has(uid)) {
                continue; // Déjà inclus depuis module 2
            }
            if (uid) seenUserIds.add(uid);
            list.push({
                id: String(r.id),
                placeId: String(r.activity_id),
                userId: uid,
                userName: r.author_full_name || r.user_name || 'Voyageur',
                authorName: r.author_full_name || r.user_name || 'Voyageur',
                rating: parseFloat(r.rating) || 0,
                comment: r.comment || '',
                createdAt: r.created_at
            });
        }
    } catch (err) {
        console.warn('⚠️ Erreur lecture safetrip_module4.evaluations:', err.message);
    }

    return list;
}

async function createEvaluation(userId, data, authorName = null) {
    const activityId = data.activityId || data.placeId;
    if (!activityId) throw new Error('activityId ou placeId requis');
    await ensureActivityExists(activityId, data);

    const existing = await queryOne('SELECT id FROM evaluations WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    if (existing) {
        // Un utilisateur = un avis par lieu (modifiable)
        return await updateEvaluation(existing.id, userId, data);
    }
    const rating = parseInt(data.rating, 10);
    if (isNaN(rating) || rating < 1 || rating > 5) {
        throw new Error('La note doit être entre 1 et 5');
    }
    const id = uuidv4();

    // Priority for author's real name: authorName (from JWT token) -> data.userName -> users table -> 'Voyageur'
    let userName = authorName || data.userName || null;
    if (!userName) {
        const u = await queryOne('SELECT full_name FROM users WHERE id = $1', [userId]);
        if (u && u.full_name) userName = u.full_name;
    }

    const isVerified = data.isVerified === true || data.is_verified === true || data.isVerified === 'true';

    const row = await queryOne(
        `INSERT INTO evaluations (id, user_id, user_name, activity_id, rating, comment, visited_date, is_verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [id, userId, userName, activityId, rating, data.comment || null, data.visitedDate || null, isVerified]
    );

    await updateActivityStats(activityId);

    const created = toCamelCase(row);
    created.userName = userName || created.userName || 'Voyageur';
    created.activity = await getActivityById(activityId);
    return created;
}

async function updateEvaluation(id, userId, data) {
    const evalItem = await queryOne('SELECT * FROM evaluations WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!evalItem) throw new Error('Évaluation non trouvée');

    let rating = evalItem.rating;
    if (data.rating !== undefined) {
        rating = parseInt(data.rating, 10);
        if (isNaN(rating) || rating < 1 || rating > 5) {
            throw new Error('La note doit être entre 1 et 5');
        }
    }
    const comment = data.comment !== undefined ? data.comment : evalItem.comment;
    const visitedDate = data.visitedDate !== undefined ? data.visitedDate : evalItem.visited_date;

    const row = await queryOne(
        `UPDATE evaluations SET
            rating = $1, comment = $2, visited_date = $3, updated_at = CURRENT_TIMESTAMP
         WHERE id = $4 AND user_id = $5
         RETURNING *`,
        [rating, comment, visitedDate, id, userId]
    );

    await updateActivityStats(evalItem.activity_id);

    const updated = toCamelCase(row);
    updated.activity = await getActivityById(evalItem.activity_id);
    return updated;
}

async function deleteEvaluation(id, userId) {
    const evalItem = await queryOne('SELECT * FROM evaluations WHERE id = $1 AND user_id = $2', [id, userId]);
    if (!evalItem) throw new Error('Évaluation non trouvée');

    const activityId = evalItem.activity_id;
    await query('DELETE FROM evaluations WHERE id = $1 AND user_id = $2', [id, userId]);
    await updateActivityStats(activityId);
    return true;
}

// ============================================
// RECOMMENDATIONS OPERATIONS
// ============================================

async function getRecommendationsByUserId(userId) {
    const rows = await query(
        `SELECT r.*, 
                a.name as act_name, a.description as act_description, a.category as act_category,
                a.location as act_location, a.latitude as act_latitude, a.longitude as act_longitude,
                a.image_url as act_image_url, a.average_rating as act_average_rating,
                a.total_reviews as act_total_reviews, a.tags as act_tags
         FROM recommendations r
         LEFT JOIN activities a ON r.activity_id = a.id
         WHERE r.user_id = $1
         ORDER BY r.score DESC`,
        [userId]
    );

    return rows.map(r => {
        const item = toCamelCase({
            id: r.id,
            user_id: r.user_id,
            activity_id: r.activity_id,
            score: r.score,
            reason: r.reason,
            context_type: r.context_type,
            is_seen: r.is_seen,
            created_at: r.created_at
        });
        if (r.act_name) {
            item.activity = toCamelCase({
                id: r.activity_id,
                name: r.act_name,
                description: r.act_description,
                category: r.act_category,
                location: r.act_location,
                latitude: r.act_latitude,
                longitude: r.act_longitude,
                image_url: r.act_image_url,
                average_rating: r.act_average_rating,
                total_reviews: r.act_total_reviews,
                tags: r.act_tags
            });
        }
        return item;
    });
}

async function markRecommendationAsSeen(id) {
    const row = await queryOne('UPDATE recommendations SET is_seen = 1 WHERE id = $1 RETURNING *', [id]);
    if (!row) throw new Error('Recommendation non trouvée');
    const item = toCamelCase(row);
    item.activity = await getActivityById(item.activityId);
    return item;
}

async function saveRecommendations(userId, recs) {
    await query('DELETE FROM recommendations WHERE user_id = $1', [userId]);
    for (const r of recs) {
        const id = uuidv4();
        await query(
            `INSERT INTO recommendations (id, user_id, activity_id, score, reason, context_type, is_seen)
             VALUES ($1, $2, $3, $4, $5, $6, 0)`,
            [id, userId, r.activityId, r.score, r.reason, r.contextType || 'preference']
        );
    }
    return getRecommendationsByUserId(userId);
}

// ============================================
// SUGGESTIONS OPERATIONS
// ============================================

async function getActiveSuggestionsByUserId(userId) {
    const rows = await query(
        `SELECT s.*, 
                a.name as act_name, a.description as act_description, a.category as act_category,
                a.location as act_location, a.latitude as act_latitude, a.longitude as act_longitude,
                a.image_url as act_image_url, a.average_rating as act_average_rating,
                a.total_reviews as act_total_reviews, a.tags as act_tags
         FROM suggestions s
         LEFT JOIN activities a ON s.activity_id = a.id
         WHERE s.user_id = $1 AND s.is_dismissed = 0 AND (s.expires_at IS NULL OR s.expires_at > CURRENT_TIMESTAMP)
         ORDER BY s.created_at DESC
         LIMIT 5`,
        [userId]
    );

    return rows.map(r => {
        const item = toCamelCase({
            id: r.id,
            user_id: r.user_id,
            activity_id: r.activity_id,
            trigger_type: r.trigger_type,
            trigger_data: r.trigger_data,
            message: r.message,
            is_dismissed: r.is_dismissed,
            created_at: r.created_at,
            expires_at: r.expires_at
        });
        if (r.act_name) {
            item.activity = toCamelCase({
                id: r.activity_id,
                name: r.act_name,
                description: r.act_description,
                category: r.act_category,
                location: r.act_location,
                latitude: r.act_latitude,
                longitude: r.act_longitude,
                image_url: r.act_image_url,
                average_rating: r.act_average_rating,
                total_reviews: r.act_total_reviews,
                tags: r.act_tags
            });
        }
        return item;
    });
}

async function getAllSuggestionsByUserId(userId) {
    const rows = await query(
        `SELECT s.*, 
                a.name as act_name, a.description as act_description, a.category as act_category,
                a.location as act_location, a.latitude as act_latitude, a.longitude as act_longitude,
                a.image_url as act_image_url, a.average_rating as act_average_rating,
                a.total_reviews as act_total_reviews, a.tags as act_tags
         FROM suggestions s
         LEFT JOIN activities a ON s.activity_id = a.id
         WHERE s.user_id = $1
         ORDER BY s.created_at DESC`,
        [userId]
    );

    return rows.map(r => {
        const item = toCamelCase({
            id: r.id,
            user_id: r.user_id,
            activity_id: r.activity_id,
            trigger_type: r.trigger_type,
            trigger_data: r.trigger_data,
            message: r.message,
            is_dismissed: r.is_dismissed,
            created_at: r.created_at,
            expires_at: r.expires_at
        });
        if (r.act_name) {
            item.activity = toCamelCase({
                id: r.activity_id,
                name: r.act_name,
                description: r.act_description,
                category: r.act_category,
                location: r.act_location,
                latitude: r.act_latitude,
                longitude: r.act_longitude,
                image_url: r.act_image_url,
                average_rating: r.act_average_rating,
                total_reviews: r.act_total_reviews,
                tags: r.act_tags
            });
        }
        return item;
    });
}

async function saveSuggestions(suggestions) {
    const saved = [];
    for (const s of suggestions) {
        const id = uuidv4();
        const row = await queryOne(
            `INSERT INTO suggestions (id, user_id, activity_id, trigger_type, trigger_data, message, is_dismissed, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6, 0, CURRENT_TIMESTAMP + INTERVAL '24 hours')
             RETURNING *`,
            [id, s.userId, s.activityId, s.triggerType, s.triggerData || '{}', s.message]
        );
        const item = toCamelCase(row);
        item.activity = await getActivityById(s.activityId);
        saved.push(item);
    }
    return saved;
}

async function dismissSuggestion(id) {
    const row = await queryOne('UPDATE suggestions SET is_dismissed = 1 WHERE id = $1 RETURNING *', [id]);
    if (!row) throw new Error('Suggestion non trouvée');
    const item = toCamelCase(row);
    item.activity = await getActivityById(item.activityId);
    return item;
}

// ============================================
// DAY PLANS (INTELLIGENT PLANNER STORAGE)
// ============================================

async function saveDayPlan(userId, planData) {
    const id = planData.id || uuidv4();
    const row = await queryOne(
        `INSERT INTO day_plans (
            id, user_id, title, start_location, start_latitude, start_longitude,
            start_time, end_time, transport_mode, total_places, total_distance_km,
            total_duration_minutes, total_travel_minutes, place_ids, steps, route_polyline, warnings, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *`,
        [
            id,
            userId,
            planData.title || `Planning du ${new Date().toLocaleDateString('fr-FR')}`,
            planData.startLocationName || planData.startLocation || 'Hôtel',
            planData.startLatitude ? parseFloat(planData.startLatitude) : null,
            planData.startLongitude ? parseFloat(planData.startLongitude) : null,
            planData.dayStartTime || planData.startTime || '09:00',
            planData.dayEndTime || planData.endTime || null,
            planData.transportMode || 'car',
            planData.totalActivitiesPlanned || planData.totalPlaces || 0,
            planData.totalDistanceKm ? parseFloat(planData.totalDistanceKm) : 0.0,
            planData.totalDurationMinutes || 0,
            planData.totalTravelMinutes || 0,
            (planData.placeIds && planData.placeIds.length > 0)
                ? planData.placeIds
                : (planData.steps || [])
                    .map(s => s.activityId)
                    .filter(id => id != null && String(id).trim().length > 0),
            JSON.stringify(planData.steps || []),
            JSON.stringify(planData.routePolyline || []),
            planData.warnings || [],
            planData.status || 'Planifié'
        ]
    );
    const item = toCamelCase(row);
    if (typeof item.steps === 'string') {
        try { item.steps = JSON.parse(item.steps); } catch (_) {}
    }
    if (typeof item.routePolyline === 'string') {
        try { item.routePolyline = JSON.parse(item.routePolyline); } catch (_) {}
    }
    return item;
}

async function getDayPlansByUserId(userId) {
    const rows = await query(
        'SELECT * FROM day_plans WHERE user_id = $1 ORDER BY created_at DESC',
        [userId]
    );
    return rows.map(r => {
        const item = toCamelCase(r);
        if (typeof item.steps === 'string') {
            try { item.steps = JSON.parse(item.steps); } catch (_) {}
        }
        if (typeof item.routePolyline === 'string') {
            try { item.routePolyline = JSON.parse(item.routePolyline); } catch (_) {}
        }
        return item;
    });
}

async function getDayPlanById(id, userId) {
    const row = await queryOne(
        'SELECT * FROM day_plans WHERE id = $1 AND user_id = $2',
        [id, userId]
    );
    if (!row) return null;
    const item = toCamelCase(row);
    if (typeof item.steps === 'string') {
        try { item.steps = JSON.parse(item.steps); } catch (_) {}
    }
    if (typeof item.routePolyline === 'string') {
        try { item.routePolyline = JSON.parse(item.routePolyline); } catch (_) {}
    }
    return item;
}

async function deleteDayPlan(id, userId) {
    await query('DELETE FROM day_plans WHERE id = $1 AND user_id = $2', [id, userId]);
    return true;
}

async function updateDayPlanStatus(id, userId, status) {
    const row = await queryOne(
        `UPDATE day_plans 
         SET status = $1, updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2 AND user_id = $3 
         RETURNING *`,
        [status, id, userId]
    );
    if (!row) return null;
    return toCamelCase(row);
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
    pool,
    query,
    initDatabase,
    toCamelCase,
    syncUser,
    // Activities (Full CRUD)
    getAllActivities,
    getActivityById,
    getActivitiesByCategory,
    searchActivities,
    getActivitiesByLocation,
    createActivity,
    updateActivity,
    deleteActivity,
    updateActivityStats,
    // Preferences (CRUD)
    getPreferencesByUserId,
    savePreferences,
    // Favorites (CRUD)
    getFavoritesByUserId,
    addFavorite,
    removeFavorite,
    removeFavoriteByActivityId,
    ensureActivityExists,
    isFavorite,
    // Journals (CRUD)
    getJournalsByUserId,
    getJournalById,
    createJournal,
    updateJournal,
    deleteJournal,
    // Memories (CRUD)
    getMemoriesByJournalId,
    getMemoryById,
    createMemory,
    updateMemory,
    deleteMemory,
    // Evaluations (CRUD)
    getEvaluationsByUserId,
    getEvaluationsByActivityId,
    getReviewsByPlaceId,
    createEvaluation,
    updateEvaluation,
    deleteEvaluation,
    // Recommendations
    getRecommendationsByUserId,
    saveRecommendations,
    markRecommendationAsSeen,
    // Suggestions
    getActiveSuggestionsByUserId,
    getAllSuggestionsByUserId,
    saveSuggestions,
    dismissSuggestion,
    // Day Plans (Intelligent Day Planner)
    saveDayPlan,
    getDayPlansByUserId,
    getDayPlanById,
    deleteDayPlan,
    updateDayPlanStatus
};
