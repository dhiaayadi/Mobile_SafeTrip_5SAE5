/* ============================================
   SafeTrip - Database Module (PostgreSQL)
   ============================================ */
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

// PostgreSQL connection pool
const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'safetrip',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

// Helper: run a query and return first row
async function getOne(sql, params = []) {
    // Convert ? placeholders to $1, $2, ... for PostgreSQL
    let pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return result.rows.length > 0 ? result.rows[0] : null;
}

// Helper: run a query and return all rows
async function getMany(sql, params = []) {
    let pgSql = convertPlaceholders(sql);
    const result = await pool.query(pgSql, params);
    return result.rows;
}

// Helper: run a query, no return needed
async function runQuery(sql, params = []) {
    let pgSql = convertPlaceholders(sql);
    await pool.query(pgSql, params);
}

// Convert SQLite ? placeholders to PostgreSQL $1, $2, ...
function convertPlaceholders(sql) {
    let i = 0;
    return sql.replace(/\?/g, () => `$${++i}`);
}

// ============================================
// DATABASE INITIALIZATION
// ============================================

async function initDatabase() {
    const client = await pool.connect();
    try {
        // Create all tables
        await client.query(`
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                full_name TEXT NOT NULL,
                avatar_url TEXT DEFAULT NULL,
                provider TEXT DEFAULT 'local',
                is_verified INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                token TEXT UNIQUE NOT NULL,
                ip_address TEXT,
                user_agent TEXT,
                expires_at TIMESTAMP NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS password_resets (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                reset_code TEXT NOT NULL,
                expires_at TIMESTAMP NOT NULL,
                used INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        await client.query(`
            CREATE TABLE IF NOT EXISTS login_attempts (
                id SERIAL PRIMARY KEY,
                email TEXT NOT NULL,
                ip_address TEXT,
                success INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Emergency contacts
        await client.query(`
            CREATE TABLE IF NOT EXISTS emergency_contacts (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                name TEXT NOT NULL,
                phone TEXT NOT NULL,
                email TEXT,
                relationship TEXT,
                is_primary INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // SOS Alerts
        await client.query(`
            CREATE TABLE IF NOT EXISTS sos_alerts (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                latitude REAL,
                longitude REAL,
                alert_type TEXT DEFAULT 'general',
                message TEXT,
                status TEXT DEFAULT 'active',
                resolved_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Incidents
        await client.query(`
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                type TEXT NOT NULL,
                description TEXT,
                latitude REAL,
                longitude REAL,
                photo_url TEXT,
                status TEXT DEFAULT 'reported',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Safe Zones
        await client.query(`
            CREATE TABLE IF NOT EXISTS safe_zones (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                radius REAL DEFAULT 500,
                is_active INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Location sharing
        await client.query(`
            CREATE TABLE IF NOT EXISTS location_sharing (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                shared_with_contact_id TEXT NOT NULL,
                share_token TEXT UNIQUE,
                is_active INTEGER DEFAULT 1,
                expires_at TIMESTAMP,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (shared_with_contact_id) REFERENCES emergency_contacts(id) ON DELETE CASCADE
            )
        `);

        // Location history
        await client.query(`
            CREATE TABLE IF NOT EXISTS location_history (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // ============================================
        // MODULE 4 TABLES (Fatma & Eya Integration)
        // ============================================

        // Activities
        await client.query(`
            CREATE TABLE IF NOT EXISTS activities (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT,
                category TEXT,
                location TEXT,
                latitude REAL,
                longitude REAL,
                image_url TEXT,
                average_rating REAL DEFAULT 4.5,
                total_reviews INTEGER DEFAULT 0,
                tags TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // User preferences
        await client.query(`
            CREATE TABLE IF NOT EXISTS user_preferences (
                id TEXT PRIMARY KEY,
                user_id TEXT UNIQUE,
                travel_style TEXT DEFAULT 'cultural',
                budget_range TEXT DEFAULT 'medium',
                preferred_climate TEXT DEFAULT 'temperate',
                dietary_restrictions TEXT DEFAULT '[]',
                interests TEXT DEFAULT '[]',
                preferred_languages TEXT DEFAULT '[]',
                accessibility_needs INTEGER DEFAULT 0,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Favorites
        await client.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                activity_id TEXT NOT NULL,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
            )
        `);

        // Travel journals
        await client.query(`
            CREATE TABLE IF NOT EXISTS travel_journals (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                destination TEXT,
                start_date TEXT,
                end_date TEXT,
                status TEXT DEFAULT 'planning',
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        // Memories
        await client.query(`
            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                journal_id TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                photo_url TEXT,
                location TEXT,
                latitude REAL,
                longitude REAL,
                mood TEXT DEFAULT 'happy',
                date TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (journal_id) REFERENCES travel_journals(id) ON DELETE CASCADE
            )
        `);

        // Evaluations / Reviews
        await client.query(`
            CREATE TABLE IF NOT EXISTS evaluations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                activity_id TEXT NOT NULL,
                rating INTEGER NOT NULL,
                comment TEXT,
                visited_date TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
            )
        `);

        // Recommendations
        await client.query(`
            CREATE TABLE IF NOT EXISTS recommendations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                activity_id TEXT NOT NULL,
                score REAL DEFAULT 0.0,
                reason TEXT,
                context_type TEXT DEFAULT 'preference',
                is_seen INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
            )
        `);

        // Suggestions
        await client.query(`
            CREATE TABLE IF NOT EXISTS suggestions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                activity_id TEXT NOT NULL,
                trigger_type TEXT NOT NULL,
                message TEXT,
                is_dismissed INTEGER DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
            )
        `);

        // AI Conversations
        await client.query(`
            CREATE TABLE IF NOT EXISTS ai_conversations (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'user',
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        `);

        console.log('✅ All tables created/verified');

        // Seed demo user
        const userCountResult = await client.query('SELECT COUNT(*) as count FROM users');
        const userCount = parseInt(userCountResult.rows[0].count);

        if (userCount === 0) {
            await createUser({ email: 'demo@safetrip.com', password: 'Demo1234!', fullName: 'Demo User' });
            console.log('✅ Demo user created: demo@safetrip.com / Demo1234!');
        }

        // Seed demo contacts
        const demoUser = await findUserByEmail('demo@safetrip.com');
        if (demoUser) {
            const existingContacts = await getEmergencyContacts(demoUser.id);
            if (existingContacts.length === 0) {
                await createEmergencyContact({ userId: demoUser.id, name: 'papa', phone: '54658277', relationship: 'Père', email: 'bahri.rania098@gmail.com', isPrimary: true });
                await createEmergencyContact({ userId: demoUser.id, name: 'mama', phone: '56442190', relationship: 'Mère', email: 'bahri.rania098@gmail.com', isPrimary: false });
                await createEmergencyContact({ userId: demoUser.id, name: 'Karim (Frère)', phone: '+33 7 11 22 33 44', relationship: 'Frère', email: 'karim@safetrip.com', isPrimary: false });
                console.log('✅ Demo emergency contacts seeded');
            }

            const existingPrefs = await getOne('SELECT id FROM user_preferences WHERE user_id = $1', [demoUser.id]);
            if (!existingPrefs) {
                await pool.query(
                    `INSERT INTO user_preferences (id, user_id, travel_style, budget_range, preferred_climate, dietary_restrictions, interests, preferred_languages, accessibility_needs) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [uuidv4(), demoUser.id, 'cultural', 'medium', 'temperate', '["halal"]', '["culture", "nature", "food"]', '["fr", "ar"]', 0]
                );
            }

            const existingJournals = await getMany('SELECT id FROM travel_journals WHERE user_id = $1', [demoUser.id]);
            if (existingJournals.length === 0) {
                const journalId = uuidv4();
                await pool.query(
                    `INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [journalId, demoUser.id, 'Échappée en Tunisie : Tunis & Carthage', 'Tunis, Tunisie', '2026-05-10', '2026-05-18', 'ongoing', 'Découverte des sites historiques et des souks de la médina.']
                );
                await pool.query(
                    `INSERT INTO memories (id, user_id, journal_id, title, description, location, latitude, longitude, mood, date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                    [uuidv4(), demoUser.id, journalId, 'Mosaïques impériales au Bardo', 'Visite inoubliable des mosaïques romaines du Musée National du Bardo.', 'Musée du Bardo, Tunis', 36.8095, 10.1345, 'happy', '2026-05-11']
                );
                await pool.query(
                    `INSERT INTO memories (id, user_id, journal_id, title, description, location, latitude, longitude, mood, date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                    [uuidv4(), demoUser.id, journalId, 'Coucher de soleil à Sidi Bou Saïd', 'Thé aux pignons au Café des Nattes face à la Méditerranée.', 'Sidi Bou Saïd', 36.8687, 10.3470, 'blessed', '2026-05-12']
                );
                console.log('✅ Demo travel journal & memories seeded');
            }
        }

        // Seed activities if empty
        const actCountResult = await client.query('SELECT COUNT(*) as count FROM activities');
        const actCount = parseInt(actCountResult.rows[0].count);
        if (actCount === 0) {
            const seedActs = [
                { name: "Musée du Bardo", description: "Le plus grand musée archéologique d'Afrique du Nord, célèbre pour ses mosaïques romaines.", category: "cultural", location: "Tunis", lat: 36.8095, lng: 10.1345, img: "https://images.unsplash.com/photo-1566073771259-6a8506099945", tags: '["histoire","art","musée"]' },
                { name: "Médina de Tunis", description: "Classée patrimoine mondial UNESCO, un dédale de ruelles et de souks traditionnels.", category: "cultural", location: "Tunis", lat: 36.7986, lng: 10.1710, img: "https://images.unsplash.com/photo-1539635278303-d4002c07eae3", tags: '["histoire","shopping","tradition"]' },
                { name: "Amphithéâtre d'El Jem", description: "L'un des plus grands amphithéâtres romains au monde, classé UNESCO.", category: "cultural", location: "El Jem", lat: 35.2960, lng: 10.7076, img: "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9", tags: '["histoire","romain","architecture"]' },
                { name: "Site archéologique de Carthage", description: "Ruines antiques de l'empire carthaginois et romain surplombant la mer.", category: "cultural", location: "Carthage", lat: 36.8528, lng: 10.3233, img: "https://images.unsplash.com/photo-1504893524553-b855bce32c67", tags: '["histoire","romain","archéologie"]' },
                { name: "Parc National d'Ichkeul", description: "Réserve naturelle UNESCO, paradis des oiseaux migrateurs et de la biodiversité.", category: "nature", location: "Bizerte", lat: 37.1580, lng: 9.6630, img: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e", tags: '["nature","oiseaux","lac"]' },
                { name: "Oasis de Tozeur", description: "Palmeraie spectaculaire de 1000 hectares au cœur du désert tunisien.", category: "nature", location: "Tozeur", lat: 33.9197, lng: 8.1335, img: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", tags: '["désert","palmeraie","oasis"]' },
                { name: "Désert de Douz", description: "Porte du Sahara, dunes infinies et excursions en dromadaire.", category: "nature", location: "Douz", lat: 33.4543, lng: 9.0262, img: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", tags: '["désert","sahara","aventure"]' },
                { name: "Île de Djerba", description: "Île méditerranéenne aux plages paradisiaques et à la culture berbère.", category: "beach", location: "Djerba", lat: 33.8076, lng: 10.8451, img: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e", tags: '["plage","île","mer"]' },
                { name: "Plongée à Tabarka", description: "Spots de plongée exceptionnels avec récifs coralliens et épaves.", category: "adventure", location: "Tabarka", lat: 36.9542, lng: 8.7580, img: "https://images.unsplash.com/photo-1544551763-46a013bb70d5", tags: '["plongée","mer","sport"]' },
                { name: "Randonnée à Aïn Draham", description: "Forêts de chênes-lièges et sentiers de montagne dans le nord-ouest.", category: "adventure", location: "Ain Draham", lat: 36.7797, lng: 8.6870, img: "https://images.unsplash.com/photo-1551632811-561732d1e306", tags: '["randonnée","forêt","montagne"]' },
                { name: "Kitesurf à Hammamet", description: "Conditions idéales pour le kitesurf et sports nautiques.", category: "adventure", location: "Hammamet", lat: 36.4000, lng: 10.6167, img: "https://images.unsplash.com/photo-1559339352-11d035aa65de", tags: '["kitesurf","sport","mer"]' },
                { name: "Dar El Jeld", description: "Restaurant gastronomique dans un palais du 18ème siècle, cuisine tunisienne raffinée.", category: "food", location: "Tunis", lat: 36.7992, lng: 10.1707, img: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4", tags: '["gastronomie","traditionnel","luxe"]' },
                { name: "Marché Central de Tunis", description: "Marché historique débordant de produits frais, épices et spécialités locales.", category: "food", location: "Tunis", lat: 36.8008, lng: 10.1800, img: "https://images.unsplash.com/photo-1488459716781-31db52582fe9", tags: '["food","marché","épices"]' },
                { name: "Café des Nattes", description: "Café traditionnel emblématique de Sidi Bou Saïd avec vue panoramique.", category: "food", location: "Sidi Bou Said", lat: 36.8687, lng: 10.3470, img: "https://images.unsplash.com/photo-1445116572660-236099ec97a0", tags: '["café","vue","tradition"]' },
                { name: "Souk El Attarine", description: "Souk des parfumeurs dans la médina, essences et artisanat traditionnel.", category: "cultural", location: "Tunis", lat: 36.7985, lng: 10.1714, img: "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a", tags: '["shopping","artisanat","parfum"]' },
                { name: "Musée de Sousse", description: "Collection archéologique remarquable avec mosaïques et objets puniques.", category: "cultural", location: "Sousse", lat: 35.8256, lng: 10.6369, img: "https://images.unsplash.com/photo-1554907984-15263bfd63bd", tags: '["musée","archéologie","mosaïques"]' }
            ];

            for (const a of seedActs) {
                await pool.query(
                    `INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, average_rating, total_reviews, tags) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                    [uuidv4(), a.name, a.description, a.category, a.location, a.lat, a.lng, a.img, 4.8, 12, a.tags]
                );
            }
            console.log(`✅ Seeded ${seedActs.length} sample activities in Tunisia`);
        }

        console.log('✅ Database initialized successfully (PostgreSQL)');
    } finally {
        client.release();
    }
}

// ============================================
// USER OPERATIONS
// ============================================

async function createUser({ email, password, fullName, provider = 'local' }) {
    const id = uuidv4();
    const hashedPassword = bcrypt.hashSync(password, 12);

    try {
        await pool.query(
            `INSERT INTO users (id, email, password, full_name, provider, is_verified) VALUES ($1, $2, $3, $4, $5, $6)`,
            [id, email.toLowerCase().trim(), hashedPassword, fullName, provider, provider !== 'local' ? 1 : 0]
        );
        return { id, email: email.toLowerCase().trim(), fullName, provider };
    } catch (err) {
        if (err.code === '23505') { // unique_violation
            throw new Error('EMAIL_EXISTS');
        }
        throw err;
    }
}

async function findUserByEmail(email) {
    return getOne('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
}

async function findUserById(id) {
    return getOne('SELECT id, email, full_name, avatar_url, phone, provider, is_verified, created_at FROM users WHERE id = $1', [id]);
}

async function findUserByIdWithPassword(id) {
    return getOne('SELECT * FROM users WHERE id = $1', [id]);
}

function verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compareSync(plainPassword, hashedPassword);
}

async function updatePassword(userId, newPassword) {
    const hashedPassword = bcrypt.hashSync(newPassword, 12);
    await runQuery('UPDATE users SET password = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [hashedPassword, userId]);
}

async function updateUser(userId, { fullName, avatarUrl, phone }) {
    if (fullName !== undefined) {
        await runQuery('UPDATE users SET full_name = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [fullName, userId]);
    }
    if (avatarUrl !== undefined) {
        await runQuery('UPDATE users SET avatar_url = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [avatarUrl, userId]);
    }
    if (phone !== undefined) {
        await runQuery('UPDATE users SET phone = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [phone, userId]);
    }
}

// ============================================
// SESSION OPERATIONS
// ============================================

async function createSession(userId, token, ipAddress, userAgent) {
    const id = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    await runQuery(
        `INSERT INTO sessions (id, user_id, token, ip_address, user_agent, expires_at) VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, userId, token, ipAddress, userAgent, expiresAt]
    );
    return { id, expiresAt };
}

async function findSession(token) {
    return getOne("SELECT * FROM sessions WHERE token = $1 AND expires_at > NOW()", [token]);
}

async function deleteSession(token) {
    await runQuery('DELETE FROM sessions WHERE token = $1', [token]);
}

async function deleteAllUserSessions(userId) {
    await runQuery('DELETE FROM sessions WHERE user_id = $1', [userId]);
}

// ============================================
// PASSWORD RESET OPERATIONS
// ============================================

async function createPasswordReset(userId) {
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const id = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Invalidate previous codes
    await runQuery('UPDATE password_resets SET used = 1 WHERE user_id = $1 AND used = 0', [userId]);

    await runQuery(
        `INSERT INTO password_resets (id, user_id, reset_code, expires_at) VALUES ($1, $2, $3, $4)`,
        [id, userId, resetCode, expiresAt]
    );
    return resetCode;
}

async function verifyResetCode(email, code) {
    const user = await findUserByEmail(email);
    if (!user) return null;

    const reset = await getOne(
        "SELECT * FROM password_resets WHERE user_id = $1 AND reset_code = $2 AND used = 0 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
        [user.id, code]
    );

    if (reset) {
        await runQuery('UPDATE password_resets SET used = 1 WHERE id = $1', [reset.id]);
        return user;
    }
    return null;
}

// ============================================
// LOGIN ATTEMPTS
// ============================================

async function recordLoginAttempt(email, ipAddress, success) {
    await runQuery('INSERT INTO login_attempts (email, ip_address, success) VALUES ($1, $2, $3)',
        [email.toLowerCase().trim(), ipAddress, success ? 1 : 0]);
}

async function getRecentFailedAttempts(email, minutes = 15) {
    const result = await pool.query(
        `SELECT COUNT(*) as count FROM login_attempts WHERE email = $1 AND success = 0 AND created_at > NOW() - INTERVAL '${minutes} minutes'`,
        [email.toLowerCase().trim()]
    );
    return parseInt(result.rows[0].count);
}

// ============================================
// SECURITY, SOS & TRACKING OPERATIONS
// ============================================

// Emergency Contacts
async function createEmergencyContact(data) {
    const id = uuidv4();
    if (data.isPrimary) {
        await runQuery('UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = $1', [data.userId]);
    }
    await runQuery(
        `INSERT INTO emergency_contacts (id, user_id, name, phone, email, relationship, is_primary) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, data.userId, data.name, data.phone, data.email || null, data.relationship || null, data.isPrimary ? 1 : 0]
    );
    return getEmergencyContactById(id);
}

async function getEmergencyContacts(userId) {
    return getMany('SELECT * FROM emergency_contacts WHERE user_id = $1 ORDER BY is_primary DESC, created_at DESC', [userId]);
}

async function getEmergencyContactById(id) {
    return getOne('SELECT * FROM emergency_contacts WHERE id = $1', [id]);
}

async function updateEmergencyContact(id, data) {
    const contact = await getEmergencyContactById(id);
    if (!contact) return null;
    const wantPrimary = data.isPrimary === true || data.isPrimary === 1 || data.isPrimary === '1' || data.is_primary === true || data.is_primary === 1 || data.is_primary === '1';
    if (wantPrimary) {
        await runQuery('UPDATE emergency_contacts SET is_primary = 0 WHERE user_id = $1', [contact.user_id]);
    }
    const finalIsPrimary = wantPrimary ? 1 : ((data.isPrimary === false || data.isPrimary === 0 || data.is_primary === false || data.is_primary === 0) ? 0 : contact.is_primary);
    await runQuery(
        'UPDATE emergency_contacts SET name = $1, phone = $2, email = $3, relationship = $4, is_primary = $5 WHERE id = $6',
        [data.name || contact.name, data.phone || contact.phone, data.email !== undefined ? data.email : contact.email, data.relationship !== undefined ? data.relationship : contact.relationship, finalIsPrimary, id]
    );
    return getEmergencyContactById(id);
}

async function deleteEmergencyContact(id) {
    await runQuery('DELETE FROM emergency_contacts WHERE id = $1', [id]);
}

// SOS Alerts
async function createSOSAlert(data) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO sos_alerts (id, user_id, latitude, longitude, alert_type, message, status) VALUES ($1, $2, $3, $4, $5, $6, 'active')`,
        [id, data.userId, data.latitude, data.longitude, data.alertType || 'general', data.message || null]
    );
    return getOne('SELECT * FROM sos_alerts WHERE id = $1', [id]);
}

async function getSOSAlerts(userId) {
    return getMany('SELECT * FROM sos_alerts WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
}

async function getSOSAlertById(id) {
    return getOne('SELECT * FROM sos_alerts WHERE id = $1', [id]);
}

async function updateSOSAlertStatus(id, status) {
    await runQuery(
        `UPDATE sos_alerts SET status = $1, resolved_at = $2 WHERE id = $3`,
        [status, status === 'resolved' ? new Date().toISOString() : null, id]
    );
    return getOne('SELECT * FROM sos_alerts WHERE id = $1', [id]);
}

async function getActiveSOSAlert(userId) {
    return getOne('SELECT * FROM sos_alerts WHERE user_id = $1 AND status = $2 ORDER BY created_at DESC LIMIT 1', [userId, 'active']);
}

// Incidents
async function createIncident(data) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO incidents (id, user_id, type, description, latitude, longitude, photo_url) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, data.userId, data.type, data.description || null, data.latitude, data.longitude, data.photoUrl || null]
    );
    return getIncidentById(id);
}

async function getIncidents(userId) {
    return getMany('SELECT * FROM incidents WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
}

async function getIncidentById(id) {
    return getOne('SELECT * FROM incidents WHERE id = $1', [id]);
}

async function getNearbyIncidents(lat, lng, radiusKm) {
    const radiusDeg = radiusKm / 111.0;
    return getMany(
        `SELECT * FROM incidents WHERE latitude BETWEEN $1 AND $2 AND longitude BETWEEN $3 AND $4 ORDER BY created_at DESC LIMIT 50`,
        [lat - radiusDeg, lat + radiusDeg, lng - radiusDeg, lng + radiusDeg]
    );
}

// Safe Zones
async function createSafeZone(data) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO safe_zones (id, user_id, name, latitude, longitude, radius) VALUES ($1, $2, $3, $4, $5, $6)`,
        [id, data.userId, data.name, data.latitude, data.longitude, data.radius || 500]
    );
    return getOne('SELECT * FROM safe_zones WHERE id = $1', [id]);
}

async function getSafeZones(userId) {
    return getMany('SELECT * FROM safe_zones WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
}

async function updateSafeZone(id, data) {
    const zone = await getOne('SELECT * FROM safe_zones WHERE id = $1', [id]);
    if (!zone) return null;
    await runQuery(
        `UPDATE safe_zones SET name = $1, latitude = $2, longitude = $3, radius = $4, is_active = $5 WHERE id = $6`,
        [data.name || zone.name, data.latitude || zone.latitude, data.longitude || zone.longitude, data.radius || zone.radius, data.isActive !== undefined ? (data.isActive ? 1 : 0) : zone.is_active, id]
    );
    return getOne('SELECT * FROM safe_zones WHERE id = $1', [id]);
}

async function deleteSafeZone(id) {
    await runQuery('DELETE FROM safe_zones WHERE id = $1', [id]);
}

// Location Tracking
async function saveLocation(userId, lat, lng) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO location_history (id, user_id, latitude, longitude) VALUES ($1, $2, $3, $4)`,
        [id, userId, lat, lng]
    );
}

async function getLocationHistory(userId, limit = 50) {
    return getMany('SELECT * FROM location_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2', [userId, limit]);
}

async function createLocationSharing(data) {
    const id = uuidv4();
    const shareToken = data.shareToken || uuidv4();
    await runQuery(
        `INSERT INTO location_sharing (id, user_id, shared_with_contact_id, share_token, expires_at) VALUES ($1, $2, $3, $4, $5)`,
        [id, data.userId, data.sharedWithContactId, shareToken, data.expiresAt || null]
    );
    return getOne('SELECT * FROM location_sharing WHERE id = $1', [id]);
}

async function stopLocationSharing(id) {
    await runQuery('UPDATE location_sharing SET is_active = 0 WHERE id = $1', [id]);
    return getOne('SELECT * FROM location_sharing WHERE id = $1', [id]);
}

async function getActiveLocationSharing(userId) {
    return getMany('SELECT * FROM location_sharing WHERE user_id = $1 AND is_active = 1', [userId]);
}

async function getLatestLocation(userId) {
    return getOne('SELECT * FROM location_history WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1', [userId]);
}

async function getLocationSharingByToken(token) {
    return getOne('SELECT * FROM location_sharing WHERE share_token = $1 AND is_active = 1', [token]);
}

// ============================================
// MODULE 4 FUNCTIONS (Fatma & Eya Integration)
// ============================================

function formatActivity(row) {
    if (!row) return null;
    return {
        id: row.id,
        name: row.name,
        description: row.description,
        category: row.category,
        location: row.location,
        latitude: row.latitude,
        longitude: row.longitude,
        imageUrl: row.image_url,
        averageRating: row.average_rating || 4.5,
        totalReviews: row.total_reviews || 0,
        tags: row.tags,
        createdAt: row.created_at
    };
}

async function getAllActivities() {
    const rows = await getMany('SELECT * FROM activities ORDER BY name ASC');
    return rows.map(formatActivity);
}

async function getActivityById(id) {
    return formatActivity(await getOne('SELECT * FROM activities WHERE id = $1', [id]));
}

async function getActivitiesByCategory(category) {
    const rows = await getMany('SELECT * FROM activities WHERE LOWER(category) = LOWER($1) ORDER BY name ASC', [category]);
    return rows.map(formatActivity);
}

async function searchActivities(query) {
    const q = `%${(query || '').toLowerCase()}%`;
    const rows = await getMany(
        'SELECT * FROM activities WHERE LOWER(name) LIKE $1 OR LOWER(description) LIKE $2 OR LOWER(location) LIKE $3 OR LOWER(category) LIKE $4 OR LOWER(tags) LIKE $5',
        [q, q, q, q, q]
    );
    return rows.map(formatActivity);
}

// User Preferences
async function getUserPreferences(userId) {
    const prefs = await getOne('SELECT * FROM user_preferences WHERE user_id = $1', [userId]);
    if (!prefs) {
        return {
            travelStyle: 'cultural',
            budgetRange: 'medium',
            preferredClimate: 'temperate',
            dietaryRestrictions: '[]',
            interests: '[]',
            preferredLanguages: '[]',
            accessibilityNeeds: 0
        };
    }
    return {
        travelStyle: prefs.travel_style,
        budgetRange: prefs.budget_range,
        preferredClimate: prefs.preferred_climate,
        dietaryRestrictions: prefs.dietary_restrictions,
        interests: prefs.interests,
        preferredLanguages: prefs.preferred_languages,
        accessibilityNeeds: prefs.accessibility_needs
    };
}

async function saveUserPreferences(userId, data) {
    const existing = await getOne('SELECT id FROM user_preferences WHERE user_id = $1', [userId]);
    if (existing) {
        await pool.query(
            `UPDATE user_preferences SET travel_style = $1, budget_range = $2, preferred_climate = $3, dietary_restrictions = $4, interests = $5, preferred_languages = $6, accessibility_needs = $7, updated_at = CURRENT_TIMESTAMP WHERE user_id = $8`,
            [data.travelStyle || 'cultural', data.budgetRange || 'medium', data.preferredClimate || 'temperate', JSON.stringify(data.dietaryRestrictions || []), JSON.stringify(data.interests || []), JSON.stringify(data.preferredLanguages || []), data.accessibilityNeeds ? 1 : 0, userId]
        );
    } else {
        await pool.query(
            `INSERT INTO user_preferences (id, user_id, travel_style, budget_range, preferred_climate, dietary_restrictions, interests, preferred_languages, accessibility_needs) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [uuidv4(), userId, data.travelStyle || 'cultural', data.budgetRange || 'medium', data.preferredClimate || 'temperate', JSON.stringify(data.dietaryRestrictions || []), JSON.stringify(data.interests || []), JSON.stringify(data.preferredLanguages || []), data.accessibilityNeeds ? 1 : 0]
        );
    }
    return getUserPreferences(userId);
}

// Favorites
async function getUserFavorites(userId) {
    const rows = await getMany(
        `SELECT f.*, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM favorites f
         JOIN activities a ON f.activity_id = a.id
         WHERE f.user_id = $1 ORDER BY f.created_at DESC`,
        [userId]
    );
    return rows.map(r => ({
        id: r.id,
        activityId: r.activity_id,
        notes: r.notes,
        createdAt: r.created_at,
        activity: formatActivity(r)
    }));
}

async function addFavorite(userId, activityId, notes) {
    const existing = await getOne('SELECT id FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    if (existing) return existing;
    const id = uuidv4();
    await runQuery(
        'INSERT INTO favorites (id, user_id, activity_id, notes) VALUES ($1, $2, $3, $4)',
        [id, userId, activityId, notes || null]
    );
    return getOne('SELECT * FROM favorites WHERE id = $1', [id]);
}

async function removeFavorite(userId, activityId) {
    await runQuery('DELETE FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
}

async function isFavorite(userId, activityId) {
    const row = await getOne('SELECT id FROM favorites WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    return !!row;
}

// Travel Journals
async function getUserJournals(userId) {
    return getMany('SELECT * FROM travel_journals WHERE user_id = $1 ORDER BY created_at DESC', [userId]);
}

async function getJournalById(id) {
    return getOne('SELECT * FROM travel_journals WHERE id = $1', [id]);
}

async function createJournal(userId, data) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [id, userId, data.title, data.destination || null, data.startDate || null, data.endDate || null, data.status || 'planning', data.notes || null]
    );
    return getJournalById(id);
}

async function updateJournal(id, data) {
    const journal = await getJournalById(id);
    if (!journal) return null;
    await runQuery(
        `UPDATE travel_journals SET title = $1, destination = $2, start_date = $3, end_date = $4, status = $5, notes = $6 WHERE id = $7`,
        [data.title || journal.title, data.destination !== undefined ? data.destination : journal.destination, data.startDate !== undefined ? data.startDate : journal.start_date, data.endDate !== undefined ? data.endDate : journal.end_date, data.status || journal.status, data.notes !== undefined ? data.notes : journal.notes, id]
    );
    return getJournalById(id);
}

async function deleteJournal(id) {
    await runQuery('DELETE FROM travel_journals WHERE id = $1', [id]);
}

// Memories
async function getMemoriesByJournal(journalId) {
    return getMany('SELECT * FROM memories WHERE journal_id = $1 ORDER BY created_at DESC', [journalId]);
}

async function createMemory(userId, journalId, data) {
    const id = uuidv4();
    await runQuery(
        `INSERT INTO memories (id, user_id, journal_id, title, description, photo_url, location, latitude, longitude, mood, date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [id, userId, journalId, data.title, data.description || null, data.photoUrl || null, data.location || null, data.latitude || null, data.longitude || null, data.mood || 'happy', data.date || null]
    );
    return getOne('SELECT * FROM memories WHERE id = $1', [id]);
}

async function updateMemory(id, data) {
    const memory = await getOne('SELECT * FROM memories WHERE id = $1', [id]);
    if (!memory) return null;
    await runQuery(
        `UPDATE memories SET title = $1, description = $2, photo_url = $3, location = $4, latitude = $5, longitude = $6, mood = $7, date = $8 WHERE id = $9`,
        [data.title || memory.title, data.description !== undefined ? data.description : memory.description, data.photoUrl !== undefined ? data.photoUrl : memory.photo_url, data.location !== undefined ? data.location : memory.location, data.latitude !== undefined ? data.latitude : memory.latitude, data.longitude !== undefined ? data.longitude : memory.longitude, data.mood || memory.mood, data.date !== undefined ? data.date : memory.date, id]
    );
    return getOne('SELECT * FROM memories WHERE id = $1', [id]);
}

async function deleteMemory(id) {
    await runQuery('DELETE FROM memories WHERE id = $1', [id]);
}

// Evaluations
async function getUserEvaluations(userId) {
    return getMany(
        `SELECT e.*, a.name as activity_name FROM evaluations e JOIN activities a ON e.activity_id = a.id WHERE e.user_id = $1 ORDER BY e.created_at DESC`,
        [userId]
    );
}

async function getActivityEvaluations(activityId) {
    return getMany('SELECT * FROM evaluations WHERE activity_id = $1 ORDER BY created_at DESC', [activityId]);
}

async function createEvaluation(userId, activityId, data) {
    const existing = await getOne('SELECT id FROM evaluations WHERE user_id = $1 AND activity_id = $2', [userId, activityId]);
    if (existing) {
        await runQuery(
            'UPDATE evaluations SET rating = $1, comment = $2, visited_date = $3 WHERE id = $4',
            [data.rating, data.comment || null, data.visitedDate || null, existing.id]
        );
        return getOne('SELECT * FROM evaluations WHERE id = $1', [existing.id]);
    }
    const id = uuidv4();
    await runQuery(
        'INSERT INTO evaluations (id, user_id, activity_id, rating, comment, visited_date) VALUES ($1, $2, $3, $4, $5, $6)',
        [id, userId, activityId, data.rating, data.comment || null, data.visitedDate || null]
    );
    // Update activity average rating
    const evals = await getMany('SELECT rating FROM evaluations WHERE activity_id = $1', [activityId]);
    if (evals.length > 0) {
        const avg = evals.reduce((s, e) => s + e.rating, 0) / evals.length;
        await runQuery('UPDATE activities SET average_rating = $1, total_reviews = $2 WHERE id = $3', [avg, evals.length, activityId]);
    }
    return getOne('SELECT * FROM evaluations WHERE id = $1', [id]);
}

async function deleteEvaluation(id) {
    await runQuery('DELETE FROM evaluations WHERE id = $1', [id]);
}

// Recommendations
async function getUserRecommendations(userId) {
    const rows = await getMany(
        `SELECT r.*, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM recommendations r
         JOIN activities a ON r.activity_id = a.id
         WHERE r.user_id = $1 ORDER BY r.score DESC`,
        [userId]
    );
    if (rows.length > 0) {
        return rows.map(r => ({
            id: r.id,
            userId: r.user_id,
            activityId: r.activity_id,
            score: r.score,
            reason: r.reason,
            contextType: r.context_type,
            isSeen: !!r.is_seen,
            activity: formatActivity(r)
        }));
    }
    return refreshUserRecommendations(userId);
}

async function refreshUserRecommendations(userId) {
    await runQuery('DELETE FROM recommendations WHERE user_id = $1', [userId]);
    const allActivities = await getMany('SELECT * FROM activities LIMIT 8');
    const recs = [];

    for (let i = 0; i < allActivities.length; i++) {
        const act = allActivities[i];
        const id = uuidv4();
        const score = 0.85 + (i % 3) * 0.05;
        let reason = 'Recommandé selon votre style de voyage';
        if (act.category === 'cultural') reason = 'Correspond à votre intérêt pour la culture et l\'histoire';
        else if (act.category === 'nature') reason = 'Idéal pour vos envies d\'évasion et de nature';
        else if (act.category === 'food') reason = 'Incontournable pour vos découvertes gastronomiques';

        await runQuery(
            'INSERT INTO recommendations (id, user_id, activity_id, score, reason, context_type, is_seen) VALUES ($1, $2, $3, $4, $5, $6, $7)',
            [id, userId, act.id, score, reason, 'preference', 0]
        );
        recs.push({
            id,
            userId,
            activityId: act.id,
            score,
            reason,
            contextType: 'preference',
            isSeen: false,
            activity: formatActivity(act)
        });
    }
    return recs;
}

// Suggestions
async function getActiveSuggestions(userId) {
    const rows = await getMany(
        `SELECT s.*, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM suggestions s
         JOIN activities a ON s.activity_id = a.id
         WHERE s.user_id = $1 AND s.is_dismissed = 0
         ORDER BY s.created_at DESC`,
        [userId]
    );
    if (rows.length > 0) {
        return rows.map(r => ({
            id: r.id,
            activityId: r.activity_id,
            triggerType: r.trigger_type,
            message: r.message,
            isDismissed: !!r.is_dismissed,
            activity: formatActivity(r)
        }));
    }
    return generateSuggestions(userId, 'smart');
}

async function generateSuggestions(userId, triggerType) {
    const act = await getOne('SELECT * FROM activities ORDER BY RANDOM() LIMIT 1');
    if (!act) return [];
    const id = uuidv4();
    const message = `Suggestion spéciale : Découvrez ${act.name} à ${act.location || 'proximité'} !`;
    await runQuery(
        'INSERT INTO suggestions (id, user_id, activity_id, trigger_type, message, is_dismissed) VALUES ($1, $2, $3, $4, $5, 0)',
        [id, userId, act.id, triggerType || 'smart', message]
    );
    return [{
        id,
        activityId: act.id,
        triggerType: triggerType || 'smart',
        message,
        isDismissed: false,
        activity: formatActivity(act)
    }];
}

async function dismissSuggestion(id) {
    await runQuery('UPDATE suggestions SET is_dismissed = 1 WHERE id = $1', [id]);
}

// ============================================
// AI CONVERSATION OPERATIONS
// ============================================

async function saveAIMessage(userId, role, content) {
    const id = uuidv4();
    await runQuery(
        'INSERT INTO ai_conversations (id, user_id, role, content) VALUES ($1, $2, $3, $4)',
        [id, userId, role, content]
    );
    return getOne('SELECT * FROM ai_conversations WHERE id = $1', [id]);
}

async function getAIConversation(userId, limit = 50) {
    return getMany(
        'SELECT * FROM ai_conversations WHERE user_id = $1 ORDER BY created_at ASC LIMIT $2',
        [userId, limit]
    );
}

async function clearAIConversation(userId) {
    await runQuery('DELETE FROM ai_conversations WHERE user_id = $1', [userId]);
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
    pool,
    initDatabase,
    createUser,
    findUserByEmail,
    findUserById,
    findUserByIdWithPassword,
    verifyPassword,
    updatePassword,
    updateUser,
    createSession,
    findSession,
    deleteSession,
    deleteAllUserSessions,
    createPasswordReset,
    verifyResetCode,
    recordLoginAttempt,
    getRecentFailedAttempts,
    // Module 3 Exports (SOS & Security)
    createEmergencyContact,
    getEmergencyContacts,
    updateEmergencyContact,
    deleteEmergencyContact,
    getEmergencyContactById,
    createSOSAlert,
    getSOSAlerts,
    getSOSAlertById,
    updateSOSAlertStatus,
    getActiveSOSAlert,
    createIncident,
    getIncidents,
    getIncidentById,
    getNearbyIncidents,
    createSafeZone,
    getSafeZones,
    updateSafeZone,
    deleteSafeZone,
    saveLocation,
    getLocationHistory,
    getLatestLocation,
    createLocationSharing,
    stopLocationSharing,
    getActiveLocationSharing,
    getLocationSharingByToken,
    // Module 4 Exports (Fatma & Eya)
    getAllActivities,
    getActivityById,
    getActivitiesByCategory,
    searchActivities,
    getUserPreferences,
    saveUserPreferences,
    getUserFavorites,
    addFavorite,
    removeFavorite,
    isFavorite,
    getUserJournals,
    getJournalById,
    createJournal,
    updateJournal,
    deleteJournal,
    getMemoriesByJournal,
    createMemory,
    updateMemory,
    deleteMemory,
    getUserEvaluations,
    getActivityEvaluations,
    createEvaluation,
    deleteEvaluation,
    getUserRecommendations,
    refreshUserRecommendations,
    getActiveSuggestions,
    generateSuggestions,
    dismissSuggestion,
    // AI Conversation Exports
    saveAIMessage,
    getAIConversation,
    clearAIConversation
};
