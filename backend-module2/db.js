// ===================================================================
// SafeTrip Module 2 - Connexion PostgreSQL & Initialisation automatique
// ===================================================================
require('dotenv').config();
const { Pool, Client } = require('pg');

const targetDbName = process.env.DB_NAME || 'safetrip_module2';

// Configuration du pool PostgreSQL
const poolConfig = process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
    }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: targetDbName,
    };

const pool = new Pool(poolConfig);

// Événements du pool pour le logging
pool.on('error', (err) => {
    console.error('❌ Erreur inattendue sur le client PostgreSQL :', err.message);
});

// Lieux réels de Tunisie pour l'auto-seeding
const SEED_PLACES = [
    {
        id: 1,
        name: 'The Residence Tunis',
        type: 'hotel',
        address: 'Les Côtes de Carthage, La Marsa, Tunis',
        latitude: 36.8778,
        longitude: 10.3242,
        rating: 4.8,
        reviews_count: 1240,
        phone_number: '+216 71 910 101',
        opening_hours: '24h/24 – 7j/7',
        description: 'Hôtel 5 étoiles de luxe au bord de la mer à La Marsa. Piscines, spa, restaurants gastronomiques et vue imprenable sur la Méditerranée.',
        is_open: true,
    },
    {
        id: 2,
        name: 'Hôtel Africa Tunis',
        type: 'hotel',
        address: 'Avenue Habib Bourguiba, Tunis Centre',
        latitude: 36.7992,
        longitude: 10.1808,
        rating: 4.3,
        reviews_count: 876,
        phone_number: '+216 71 347 477',
        opening_hours: '24h/24 – 7j/7',
        description: 'Hôtel emblématique sur l\'avenue Habib Bourguiba, en plein centre de Tunis. Vue panoramique depuis les chambres supérieures, restaurant rooftop.',
        is_open: true,
    },
    {
        id: 3,
        name: 'Laico Tunis',
        type: 'hotel',
        address: 'Avenue de la Ligue Arabe, Tunis',
        latitude: 36.8120,
        longitude: 10.1728,
        rating: 4.5,
        reviews_count: 654,
        phone_number: '+216 71 788 100',
        opening_hours: '24h/24 – 7j/7',
        description: 'Hôtel 5 étoiles au coeur de Tunis avec piscine extérieure, centre d\'affaires et plusieurs restaurants. Idéal pour voyageurs d\'affaires et touristes.',
        is_open: true,
    },
    {
        id: 4,
        name: 'Restaurant Dar El Jeld',
        type: 'restaurant',
        address: '5-10 Rue Dar El Jeld, Médina de Tunis',
        latitude: 36.7978,
        longitude: 10.1685,
        rating: 4.9,
        reviews_count: 980,
        phone_number: '+216 71 560 916',
        opening_hours: '12:30–15:00 / 19:00–23:00',
        description: 'Restaurant gastronomique tunisien dans un palais du XVIIe siècle. Spécialités régionales raffinées : brik, couscous royal, tajine d\'agneau. Classé meilleur restaurant de Tunisie.',
        is_open: true,
    },
    {
        id: 5,
        name: 'Café Saf Saf – Sidi Bou Said',
        type: 'restaurant',
        address: 'Place Sidi Bou Said, Sidi Bou Said',
        latitude: 36.8711,
        longitude: 10.3413,
        rating: 4.6,
        reviews_count: 2100,
        phone_number: '+216 71 740 267',
        opening_hours: '08:00 – 23:00',
        description: 'Café historique avec vue panoramique sur la Méditerranée. Célèbre pour son thé à la menthe et ses bambalouni (beignets). Ambiance unique dans le village bleu et blanc.',
        is_open: true,
    },
    {
        id: 6,
        name: 'Restaurant Le Berbère',
        type: 'restaurant',
        address: 'Place du Gouvernement, Médina de Tunis',
        latitude: 36.7985,
        longitude: 10.1702,
        rating: 4.7,
        reviews_count: 512,
        phone_number: '+216 71 560 988',
        opening_hours: '12:00 – 23:00',
        description: 'Cuisine tunisienne authentique dans un riad traditionnel de la Médina. Couscous, tajines, brik à l\'oeuf et pâtisseries locales. Cadre exceptionnel.',
        is_open: true,
    },
    {
        id: 7,
        name: 'Pharmacie Centrale de Tunis',
        type: 'pharmacie',
        address: '33 Avenue Habib Bourguiba, Tunis',
        latitude: 36.7994,
        longitude: 10.1823,
        rating: 4.4,
        reviews_count: 210,
        phone_number: '+216 71 330 880',
        opening_hours: 'Lun-Sam : 08:00–20:00 (garde de nuit)',
        description: 'Grande pharmacie en centre-ville avec large gamme de médicaments, matériel médical et parapharmacie. Service de garde nocturne.',
        is_open: true,
    },
    {
        id: 8,
        name: 'Pharmacie El Menzah',
        type: 'pharmacie',
        address: 'Avenue Tahar Ben Ammar, El Menzah, Tunis',
        latitude: 36.8378,
        longitude: 10.1959,
        rating: 4.5,
        reviews_count: 145,
        phone_number: '+216 71 234 100',
        opening_hours: 'Lun-Sam : 08:30–19:30',
        description: 'Pharmacie moderne dans le quartier résidentiel d\'El Menzah. Conseils personnalisés, médicaments sur ordonnance et sans ordonnance.',
        is_open: true,
    },
    {
        id: 9,
        name: 'Hôpital Charles Nicolle',
        type: 'hopital',
        address: 'Boulevard du 9 Avril 1938, Tunis',
        latitude: 36.8193,
        longitude: 10.1649,
        rating: 4.1,
        reviews_count: 430,
        phone_number: '+216 71 578 000',
        opening_hours: 'Urgences 24h/24 – 7j/7',
        description: 'Principal hôpital universitaire de Tunis. Services d\'urgences, chirurgie, cardiologie, pédiatrie et réanimation. Centre de traumatologie.',
        is_open: true,
    },
    {
        id: 10,
        name: 'Clinique Les Oliviers',
        type: 'hopital',
        address: 'Avenue Taïeb Mehiri, La Soukra, Tunis',
        latitude: 36.8620,
        longitude: 10.2150,
        rating: 4.6,
        reviews_count: 318,
        phone_number: '+216 71 768 777',
        opening_hours: 'Urgences 24h/24 – 7j/7',
        description: 'Clinique privée de référence à Tunis. Médecine générale, chirurgie orthopédique, cardiologie, gynécologie et maternité.',
        is_open: true,
    },
    {
        id: 11,
        name: 'Sûreté Nationale – Tunis Centre',
        type: 'commissariat',
        address: 'Avenue Habib Bourguiba, Tunis',
        latitude: 36.7986,
        longitude: 10.1793,
        rating: 3.9,
        reviews_count: 87,
        phone_number: '+216 71 340 880',
        opening_hours: '24h/24 – 7j/7',
        description: 'Commissariat central de Tunis. Déclarations de vol, perte de documents, assistance aux voyageurs étrangers. Permanence 24h/24.',
        is_open: true,
    },
    {
        id: 12,
        name: 'Commissariat de La Marsa',
        type: 'commissariat',
        address: 'Avenue de la République, La Marsa',
        latitude: 36.8783,
        longitude: 10.3255,
        rating: 4.0,
        reviews_count: 62,
        phone_number: '+216 71 774 133',
        opening_hours: '24h/24 – 7j/7',
        description: 'Commissariat de police de La Marsa. Assistance aux touristes, déclaration de vols, urgences policières.',
        is_open: true,
    },
    {
        id: 13,
        name: 'Médina de Tunis (UNESCO)',
        type: 'site_touristique',
        address: 'Médina, Tunis',
        latitude: 36.7984,
        longitude: 10.1714,
        rating: 4.9,
        reviews_count: 5600,
        phone_number: '+216 71 260 063',
        opening_hours: '08:00 – 20:00',
        description: 'Médina classée au patrimoine mondial de l\'UNESCO. Souks, mosquée Zitouna, palais beylicaux, artisanat traditionnel.',
        is_open: true,
    },
    {
        id: 14,
        name: 'Site Archéologique de Carthage',
        type: 'site_touristique',
        address: 'Carthage, Tunis',
        latitude: 36.8528,
        longitude: 10.3238,
        rating: 4.8,
        reviews_count: 3800,
        phone_number: '+216 71 730 036',
        opening_hours: '08:30–17:00',
        description: 'Vestiges de l\'antique Carthage classés UNESCO. Thermes d\'Antonin, colline de Byrsa, musée national. Histoire de 3000 ans.',
        is_open: true,
    },
    {
        id: 15,
        name: 'Village de Sidi Bou Said',
        type: 'site_touristique',
        address: 'Sidi Bou Said, Gouvernorat de Tunis',
        latitude: 36.8711,
        longitude: 10.3412,
        rating: 4.9,
        reviews_count: 7200,
        phone_number: null,
        opening_hours: 'Accès libre – commerces 09:00–22:00',
        description: 'Village pittoresque aux maisons blanches et bleues surplombant la Méditerranée. Palais Ennejma Ezzahra, galeries d\'art, cafés et ruelles authentiques.',
        is_open: true,
    },
    {
        id: 16,
        name: 'Musée National du Bardo',
        type: 'site_touristique',
        address: 'Le Bardo, Tunis',
        latitude: 36.8093,
        longitude: 10.1349,
        rating: 4.7,
        reviews_count: 4100,
        phone_number: '+216 71 513 842',
        opening_hours: 'Mar-Dim : 09:30–17:00',
        description: 'L\'un des plus grands musées d\'Afrique du Nord. Collection de mosaïques romaines exceptionnelle, antiquités préhistoriques et islamiques.',
        is_open: true,
    },
    {
        id: 17,
        name: 'Amphithéâtre d\'El Jem (UNESCO)',
        type: 'site_touristique',
        address: 'El Jem, Gouvernorat de Mahdia',
        latitude: 35.2966,
        longitude: 10.7068,
        rating: 4.9,
        reviews_count: 6500,
        phone_number: '+216 73 630 411',
        opening_hours: '08:00 – 19:00',
        description: 'Troisième plus grand amphithéâtre romain du monde, classé UNESCO. Capacité de 35 000 spectateurs.',
        is_open: true,
    },
    {
        id: 18,
        name: 'Souk des Chèchias – Médina',
        type: 'commerce',
        address: 'Souk des Chèchias, Médina, Tunis',
        latitude: 36.7991,
        longitude: 10.1708,
        rating: 4.6,
        reviews_count: 890,
        phone_number: null,
        opening_hours: 'Lun-Sam : 09:00–19:00',
        description: 'Souk traditionnel spécialisé dans la fabrication artisanale de la chéchia, coiffure tunisienne emblématique.',
        is_open: true,
    },
    {
        id: 19,
        name: 'Centre Commercial Azur City',
        type: 'commerce',
        address: 'Route de La Marsa, La Soukra, Tunis',
        latitude: 36.8589,
        longitude: 10.2289,
        rating: 4.3,
        reviews_count: 1650,
        phone_number: '+216 71 868 000',
        opening_hours: '10:00–22:00 (7j/7)',
        description: 'Grand centre commercial moderne avec enseignes nationales et internationales, cinéma multiplexe et food court.',
        is_open: true,
    },
];

/**
 * Tente de créer la base de données automatiquement si elle n'existe pas encore
 */
async function ensureDatabaseExists() {
    if (process.env.DATABASE_URL) return; // Si URL complète (hébergeur distant), on n'exécute pas CREATE DATABASE

    const adminClient = new Client({
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 10) || 5432,
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        database: 'postgres', // Connexion à la base par défaut pour vérifier / créer la cible
    });

    try {
        await adminClient.connect();
        const check = await adminClient.query(
            `SELECT 1 FROM pg_database WHERE datname = $1;`,
            [targetDbName]
        );

        if (check.rows.length === 0) {
            console.log(`📦 Création automatique de la base PostgreSQL "${targetDbName}"...`);
            await adminClient.query(`CREATE DATABASE "${targetDbName}";`);
            console.log(`✅ Base de données "${targetDbName}" créée avec succès !`);
        }
    } catch (err) {
        // Ignorer si la base existe déjà ou si pas de droits superadmin
    } finally {
        await adminClient.end().catch(() => {});
    }
}

/**
 * Initialisation automatique des tables et données dans PostgreSQL
 */
async function initDB() {
    try {
        console.log('🔄 Connexion à PostgreSQL...');

        // Tentative de vérification/création de la BDD si besoin
        await ensureDatabaseExists();

        // 1. Création de la table places
        await pool.query(`
            CREATE TABLE IF NOT EXISTS places (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(50) NOT NULL,
                address VARCHAR(500) NOT NULL,
                latitude DOUBLE PRECISION NOT NULL,
                longitude DOUBLE PRECISION NOT NULL,
                rating DOUBLE PRECISION DEFAULT 5.0,
                reviews_count INTEGER DEFAULT 0,
                phone_number VARCHAR(50),
                opening_hours VARCHAR(255),
                description TEXT,
                image_url VARCHAR(500),
                is_open BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // 2. Création de la table reviews
        await pool.query(`
            CREATE TABLE IF NOT EXISTS reviews (
                id SERIAL PRIMARY KEY,
                place_id INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
                author_name VARCHAR(100) NOT NULL,
                rating DOUBLE PRECISION NOT NULL,
                safety_level VARCHAR(50) NOT NULL DEFAULT 'tres_sur',
                visit_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                comment TEXT,
                recommends BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Index
        await pool.query(`CREATE INDEX IF NOT EXISTS idx_places_type ON places(type);`);
        await pool.query(`CREATE INDEX IF NOT EXISTS idx_places_name ON places(name);`);
        await pool.query(`CREATE INDEX IF NOT EXISTS idx_reviews_place_id ON reviews(place_id);`);

        // 3. Vérification si des lieux existent déjà
        const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM places;');
        const count = countRes.rows[0].count;

        if (count === 0) {
            console.log('🌱 Insertion initiale des 19 lieux réels de Tunisie dans PostgreSQL...');
            for (const p of SEED_PLACES) {
                await pool.query(
                    `INSERT INTO places (id, name, type, address, latitude, longitude, rating, reviews_count, phone_number, opening_hours, description, is_open)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                     ON CONFLICT (id) DO NOTHING;`,
                    [
                        p.id,
                        p.name,
                        p.type,
                        p.address,
                        p.latitude,
                        p.longitude,
                        p.rating,
                        p.reviews_count,
                        p.phone_number,
                        p.opening_hours,
                        p.description,
                        p.is_open,
                    ]
                );
            }

            // Réaligner la séquence ID
            await pool.query(`SELECT setval('places_id_seq', (SELECT COALESCE(MAX(id), 1) FROM places));`);

            // Avis initiaux
            await pool.query(
                `INSERT INTO reviews (place_id, author_name, rating, safety_level, visit_date, comment, recommends)
                 VALUES 
                 (1, 'Alexandre_T', 4.8, 'tres_sur', NOW() - INTERVAL '3 days', 'Endroit exceptionnel face à la mer, très sécurisé et personnel très professionnel.', TRUE),
                 (1, 'Yasmine_B', 5.0, 'tres_sur', NOW() - INTERVAL '10 days', 'Service de conciergerie remarquable, spa magnifique et chambres d''une propreté irréprochable.', TRUE);`
            );

            console.log('✅ Base de données PostgreSQL initialisée avec succès avec les lieux de Tunisie !');
        } else {
            console.log(`ℹ️ Base PostgreSQL prête avec ${count} lieux.`);
        }
    } catch (err) {
        console.error('⚠️ Avertissement connexion PostgreSQL :', err.message);
        console.log('💡 Vérifiez vos identifiants dans .env ou que le service PostgreSQL est bien démarré sur le port 5432.');
    }
}

/**
 * Convertit un enregistrement SQL (snake_case) vers le format JSON camelCase attendu par Flutter
 */
function toPlaceDto(row, userLat, userLng) {
    let distance = 0.0;
    if (userLat != null && userLng != null && row.latitude != null && row.longitude != null) {
        distance = calculateDistanceKm(userLat, userLng, row.latitude, row.longitude);
        distance = Math.round(distance * 10) / 10;
    }

    return {
        id: String(row.id),
        name: row.name,
        type: row.type,
        address: row.address,
        latitude: parseFloat(row.latitude),
        longitude: parseFloat(row.longitude),
        distance: distance,
        rating: parseFloat(row.rating || 5.0),
        reviewsCount: parseInt(row.reviews_count || 0, 10),
        phoneNumber: row.phone_number || null,
        openingHours: row.opening_hours || null,
        description: row.description || null,
        imageUrl: row.image_url || null,
        isOpen: row.is_open !== false,
    };
}

/**
 * Convertit un avis SQL vers le DTO JSON attendu par Flutter
 */
function toReviewDto(row) {
    return {
        id: String(row.id),
        placeId: String(row.place_id),
        authorName: row.author_name,
        rating: parseFloat(row.rating),
        safetyLevel: row.safety_level,
        visitDate: row.visit_date ? new Date(row.visit_date).toISOString() : new Date().toISOString(),
        comment: row.comment || '',
        recommends: row.recommends !== false,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    };
}

/**
 * Calcul de distance géographique (Haversine) en km
 */
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

module.exports = {
    pool,
    initDB,
    toPlaceDto,
    toReviewDto,
    calculateDistanceKm,
};
