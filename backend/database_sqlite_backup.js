/* ============================================
   SafeTrip - Database Module (sql.js - Pure JS SQLite)
   ============================================ */
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'safetrip.db');

let db;

async function initDatabase() {
    const SQL = await initSqlJs();
    
    // Load existing database or create new
    if (fs.existsSync(DB_PATH)) {
        const buffer = fs.readFileSync(DB_PATH);
        db = new SQL.Database(buffer);
    } else {
        db = new SQL.Database();
    }

    // Create tables
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            full_name TEXT NOT NULL,
            avatar_url TEXT DEFAULT NULL,
            provider TEXT DEFAULT 'local',
            is_verified INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS sessions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            token TEXT UNIQUE NOT NULL,
            ip_address TEXT,
            user_agent TEXT,
            expires_at DATETIME NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS password_resets (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            reset_code TEXT NOT NULL,
            expires_at DATETIME NOT NULL,
            used INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS login_attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL,
            ip_address TEXT,
            success INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // Emergency contacts
    db.run(`
        CREATE TABLE IF NOT EXISTS emergency_contacts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            relationship TEXT,
            is_primary INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // SOS Alerts
    db.run(`
        CREATE TABLE IF NOT EXISTS sos_alerts (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            alert_type TEXT DEFAULT 'general',
            message TEXT,
            status TEXT DEFAULT 'active',
            resolved_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Incidents
    db.run(`
        CREATE TABLE IF NOT EXISTS incidents (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            type TEXT NOT NULL,
            description TEXT,
            latitude REAL,
            longitude REAL,
            photo_url TEXT,
            status TEXT DEFAULT 'reported',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Safe Zones
    db.run(`
        CREATE TABLE IF NOT EXISTS safe_zones (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            name TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            radius REAL DEFAULT 500,
            is_active INTEGER DEFAULT 1,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Location sharing
    db.run(`
        CREATE TABLE IF NOT EXISTS location_sharing (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            shared_with_contact_id TEXT NOT NULL,
            share_token TEXT UNIQUE,
            is_active INTEGER DEFAULT 1,
            expires_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (shared_with_contact_id) REFERENCES emergency_contacts(id) ON DELETE CASCADE
        )
    `);

    try {
        db.run('ALTER TABLE location_sharing ADD COLUMN share_token TEXT');
    } catch (_) {}

    // Location history
    db.run(`
        CREATE TABLE IF NOT EXISTS location_history (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // ============================================
    // MODULE 4 TABLES (Fatma & Eya Integration)
    // ============================================

    // Activities
    db.run(`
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
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // User preferences
    db.run(`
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
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Favorites
    db.run(`
        CREATE TABLE IF NOT EXISTS favorites (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            activity_id TEXT NOT NULL,
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
        )
    `);

    // Travel journals
    db.run(`
        CREATE TABLE IF NOT EXISTS travel_journals (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            title TEXT NOT NULL,
            destination TEXT,
            start_date TEXT,
            end_date TEXT,
            status TEXT DEFAULT 'planning',
            notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Memories
    db.run(`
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
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (journal_id) REFERENCES travel_journals(id) ON DELETE CASCADE
        )
    `);

    // Evaluations / Reviews
    db.run(`
        CREATE TABLE IF NOT EXISTS evaluations (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            activity_id TEXT NOT NULL,
            rating INTEGER NOT NULL,
            comment TEXT,
            visited_date TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
        )
    `);

    // Recommendations
    db.run(`
        CREATE TABLE IF NOT EXISTS recommendations (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            activity_id TEXT NOT NULL,
            score REAL DEFAULT 0.0,
            reason TEXT,
            context_type TEXT DEFAULT 'preference',
            is_seen INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
        )
    `);

    // Suggestions
    db.run(`
        CREATE TABLE IF NOT EXISTS suggestions (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            activity_id TEXT NOT NULL,
            trigger_type TEXT NOT NULL,
            message TEXT,
            is_dismissed INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
        )
    `);

    // Create demo user if no users exist
    const result = db.exec('SELECT COUNT(*) as count FROM users');
    const userCount = result.length > 0 ? result[0].values[0][0] : 0;
    
    if (userCount === 0) {
        createUser({
            email: 'demo@safetrip.com',
            password: 'Demo1234!',
            fullName: 'Demo User'
        });
        console.log('✅ Demo user created: demo@safetrip.com / Demo1234!');
    }

    // Seed default emergency contacts for demo user if none exist
    const demoUser = findUserByEmail('demo@safetrip.com');
    if (demoUser) {
        const existingContacts = getEmergencyContacts(demoUser.id);
        if (existingContacts.length === 0) {
            createEmergencyContact({
                userId: demoUser.id,
                name: 'Maman',
                phone: '+33 6 12 34 56 78',
                relationship: 'Mère',
                email: 'maman@safetrip.com',
                isPrimary: true
            });
            createEmergencyContact({
                userId: demoUser.id,
                name: 'Papa',
                phone: '+33 6 98 76 54 32',
                relationship: 'Père',
                email: 'papa@safetrip.com',
                isPrimary: false
            });
            createEmergencyContact({
                userId: demoUser.id,
                name: 'Karim (Frère)',
                phone: '+33 7 11 22 33 44',
                relationship: 'Frère',
                email: 'karim@safetrip.com',
                isPrimary: false
            });
            console.log('✅ Demo emergency family contacts seeded');
        }

        // Seed default preferences for demo user
        const existingPrefs = getOne('SELECT id FROM user_preferences WHERE user_id = ?', [demoUser.id]);
        if (!existingPrefs) {
            runQuery(
                `INSERT INTO user_preferences (id, user_id, travel_style, budget_range, preferred_climate, dietary_restrictions, interests, preferred_languages, accessibility_needs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [uuidv4(), demoUser.id, 'cultural', 'medium', 'temperate', '["halal"]', '["culture", "nature", "food"]', '["fr", "ar"]', 0]
            );
        }

        // Seed sample journal for demo user
        const existingJournals = getMany('SELECT id FROM travel_journals WHERE user_id = ?', [demoUser.id]);
        if (existingJournals.length === 0) {
            const journalId = uuidv4();
            runQuery(
                `INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [journalId, demoUser.id, 'Échappée en Tunisie : Tunis & Carthage', 'Tunis, Tunisie', '2026-05-10', '2026-05-18', 'ongoing', 'Découverte des sites historiques et des souks de la médina.']
            );
            runQuery(
                `INSERT INTO memories (id, user_id, journal_id, title, description, location, latitude, longitude, mood, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [uuidv4(), demoUser.id, journalId, 'Mosaïques impériales au Bardo', 'Visite inoubliable des mosaïques romaines du Musée National du Bardo.', 'Musée du Bardo, Tunis', 36.8095, 10.1345, 'happy', '2026-05-11']
            );
            runQuery(
                `INSERT INTO memories (id, user_id, journal_id, title, description, location, latitude, longitude, mood, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [uuidv4(), demoUser.id, journalId, 'Coucher de soleil à Sidi Bou Saïd', 'Thé aux pignons au Café des Nattes face à la Méditerranée.', 'Sidi Bou Saïd', 36.8687, 10.3470, 'blessed', '2026-05-12']
            );
            console.log('✅ Demo travel journal & memories seeded');
        }
    }

    // Seed activities if empty
    const actResult = db.exec('SELECT COUNT(*) as count FROM activities');
    const actCount = actResult.length > 0 ? actResult[0].values[0][0] : 0;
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
            runQuery(
                `INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, average_rating, total_reviews, tags) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [uuidv4(), a.name, a.description, a.category, a.location, a.lat, a.lng, a.img, 4.8, 12, a.tags]
            );
        }
        console.log(`✅ Seeded ${seedActs.length} sample activities in Tunisia`);
    }

    saveDb();
    console.log('✅ Database initialized successfully');
    return db;
}

// Save database to file
function saveDb() {
    if (db) {
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(DB_PATH, buffer);
    }
}

// Helper: run a query and return first result as object
function getOne(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    if (stmt.step()) {
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        stmt.free();
        const obj = {};
        columns.forEach((col, i) => { obj[col] = values[i]; });
        return obj;
    }
    stmt.free();
    return null;
}

// Helper: run a query and return all results as array of objects
function getMany(sql, params = []) {
    const stmt = db.prepare(sql);
    stmt.bind(params);
    const results = [];
    while (stmt.step()) {
        const columns = stmt.getColumnNames();
        const values = stmt.get();
        const obj = {};
        columns.forEach((col, i) => { obj[col] = values[i]; });
        results.push(obj);
    }
    stmt.free();
    return results;
}

// Helper: run a query, no return needed
function runQuery(sql, params = []) {
    db.run(sql, params);
    saveDb();
}

// ============================================
// USER OPERATIONS
// ============================================

function createUser({ email, password, fullName, provider = 'local' }) {
    const id = uuidv4();
    const hashedPassword = bcrypt.hashSync(password, 12);
    
    try {
        runQuery(
            `INSERT INTO users (id, email, password, full_name, provider, is_verified) VALUES (?, ?, ?, ?, ?, ?)`,
            [id, email.toLowerCase().trim(), hashedPassword, fullName, provider, provider !== 'local' ? 1 : 0]
        );
        return { id, email: email.toLowerCase().trim(), fullName, provider };
    } catch (err) {
        if (err.message && err.message.includes('UNIQUE constraint')) {
            throw new Error('EMAIL_EXISTS');
        }
        throw err;
    }
}

function findUserByEmail(email) {
    return getOne('SELECT * FROM users WHERE email = ?', [email.toLowerCase().trim()]);
}

function findUserById(id) {
    return getOne('SELECT id, email, full_name, avatar_url, provider, is_verified, created_at FROM users WHERE id = ?', [id]);
}

function verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compareSync(plainPassword, hashedPassword);
}

function updatePassword(userId, newPassword) {
    const hashedPassword = bcrypt.hashSync(newPassword, 12);
    runQuery('UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [hashedPassword, userId]);
}

function updateUser(userId, { fullName, avatarUrl }) {
    if (fullName) {
        runQuery('UPDATE users SET full_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [fullName, userId]);
    }
    if (avatarUrl) {
        runQuery('UPDATE users SET avatar_url = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?', [avatarUrl, userId]);
    }
}

// ============================================
// SESSION OPERATIONS
// ============================================

function createSession(userId, token, ipAddress, userAgent) {
    const id = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    
    runQuery(
        `INSERT INTO sessions (id, user_id, token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, userId, token, ipAddress, userAgent, expiresAt]
    );
    return { id, expiresAt };
}

function findSession(token) {
    return getOne("SELECT * FROM sessions WHERE token = ? AND expires_at > datetime('now')", [token]);
}

function deleteSession(token) {
    runQuery('DELETE FROM sessions WHERE token = ?', [token]);
}

function deleteAllUserSessions(userId) {
    runQuery('DELETE FROM sessions WHERE user_id = ?', [userId]);
}

// ============================================
// PASSWORD RESET OPERATIONS
// ============================================

function createPasswordReset(userId) {
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const id = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    // Invalidate previous codes
    runQuery('UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0', [userId]);

    runQuery(
        `INSERT INTO password_resets (id, user_id, reset_code, expires_at) VALUES (?, ?, ?, ?)`,
        [id, userId, resetCode, expiresAt]
    );
    return resetCode;
}

function verifyResetCode(email, code) {
    const user = findUserByEmail(email);
    if (!user) return null;

    const reset = getOne(
        "SELECT * FROM password_resets WHERE user_id = ? AND reset_code = ? AND used = 0 AND expires_at > datetime('now') ORDER BY created_at DESC LIMIT 1",
        [user.id, code]
    );
    
    if (reset) {
        runQuery('UPDATE password_resets SET used = 1 WHERE id = ?', [reset.id]);
        return user;
    }
    return null;
}

// ============================================
// LOGIN ATTEMPTS
// ============================================

function recordLoginAttempt(email, ipAddress, success) {
    runQuery('INSERT INTO login_attempts (email, ip_address, success) VALUES (?, ?, ?)', 
        [email.toLowerCase().trim(), ipAddress, success ? 1 : 0]);
}

function getRecentFailedAttempts(email, minutes = 15) {
    const result = db.exec(
        `SELECT COUNT(*) as count FROM login_attempts WHERE email = ? AND success = 0 AND created_at > datetime('now', '-${minutes} minutes')`,
        [email.toLowerCase().trim()]
    );
    return result.length > 0 ? result[0].values[0][0] : 0;
}

// ============================================
// SECURITY, SOS & TRACKING OPERATIONS
// ============================================

// Emergency Contacts
function createEmergencyContact(data) {
    const id = uuidv4();
    runQuery(
        `INSERT INTO emergency_contacts (id, user_id, name, phone, email, relationship, is_primary) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, data.userId, data.name, data.phone, data.email || null, data.relationship || null, data.isPrimary ? 1 : 0]
    );
    return getEmergencyContactById(id);
}

function getEmergencyContacts(userId) {
    return getMany('SELECT * FROM emergency_contacts WHERE user_id = ? ORDER BY is_primary DESC, created_at DESC', [userId]);
}

function getEmergencyContactById(id) {
    return getOne('SELECT * FROM emergency_contacts WHERE id = ?', [id]);
}

function updateEmergencyContact(id, data) {
    const contact = getEmergencyContactById(id);
    if (!contact) return null;
    runQuery(
        `UPDATE emergency_contacts SET name = ?, phone = ?, email = ?, relationship = ?, is_primary = ? WHERE id = ?`,
        [data.name || contact.name, data.phone || contact.phone, data.email !== undefined ? data.email : contact.email, data.relationship !== undefined ? data.relationship : contact.relationship, data.isPrimary !== undefined ? (data.isPrimary ? 1 : 0) : contact.is_primary, id]
    );
    return getEmergencyContactById(id);
}

function deleteEmergencyContact(id) {
    runQuery('DELETE FROM emergency_contacts WHERE id = ?', [id]);
}

// SOS Alerts
function createSOSAlert(data) {
    const id = uuidv4();
    runQuery(
        `INSERT INTO sos_alerts (id, user_id, latitude, longitude, alert_type, message, status) VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        [id, data.userId, data.latitude, data.longitude, data.alertType || 'general', data.message || null]
    );
    return getOne('SELECT * FROM sos_alerts WHERE id = ?', [id]);
}

function getSOSAlerts(userId) {
    return getMany('SELECT * FROM sos_alerts WHERE user_id = ? ORDER BY created_at DESC', [userId]);
}

function getSOSAlertById(id) {
    return getOne('SELECT * FROM sos_alerts WHERE id = ?', [id]);
}

function updateSOSAlertStatus(id, status) {
    runQuery(
        `UPDATE sos_alerts SET status = ?, resolved_at = ? WHERE id = ?`,
        [status, status === 'resolved' ? new Date().toISOString() : null, id]
    );
    return getOne('SELECT * FROM sos_alerts WHERE id = ?', [id]);
}

function getActiveSOSAlert(userId) {
    return getOne('SELECT * FROM sos_alerts WHERE user_id = ? AND status = ? ORDER BY created_at DESC LIMIT 1', [userId, 'active']);
}

// Incidents
function createIncident(data) {
    const id = uuidv4();
    runQuery(
        `INSERT INTO incidents (id, user_id, type, description, latitude, longitude, photo_url) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [id, data.userId, data.type, data.description || null, data.latitude, data.longitude, data.photoUrl || null]
    );
    return getIncidentById(id);
}

function getIncidents(userId) {
    return getMany('SELECT * FROM incidents WHERE user_id = ? ORDER BY created_at DESC', [userId]);
}

function getIncidentById(id) {
    return getOne('SELECT * FROM incidents WHERE id = ?', [id]);
}

function getNearbyIncidents(lat, lng, radiusKm) {
    // Basic approximation: 1 degree latitude is approx 111km
    const radiusDeg = radiusKm / 111.0;
    return getMany(
        `SELECT * FROM incidents WHERE latitude BETWEEN ? AND ? AND longitude BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 50`,
        [lat - radiusDeg, lat + radiusDeg, lng - radiusDeg, lng + radiusDeg]
    );
}

// Safe Zones
function createSafeZone(data) {
    const id = uuidv4();
    runQuery(
        `INSERT INTO safe_zones (id, user_id, name, latitude, longitude, radius) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, data.userId, data.name, data.latitude, data.longitude, data.radius || 500]
    );
    return getOne('SELECT * FROM safe_zones WHERE id = ?', [id]);
}

function getSafeZones(userId) {
    return getMany('SELECT * FROM safe_zones WHERE user_id = ? ORDER BY created_at DESC', [userId]);
}

function updateSafeZone(id, data) {
    const zone = getOne('SELECT * FROM safe_zones WHERE id = ?', [id]);
    if (!zone) return null;
    runQuery(
        `UPDATE safe_zones SET name = ?, latitude = ?, longitude = ?, radius = ?, is_active = ? WHERE id = ?`,
        [data.name || zone.name, data.latitude || zone.latitude, data.longitude || zone.longitude, data.radius || zone.radius, data.isActive !== undefined ? (data.isActive ? 1 : 0) : zone.is_active, id]
    );
    return getOne('SELECT * FROM safe_zones WHERE id = ?', [id]);
}

function deleteSafeZone(id) {
    runQuery('DELETE FROM safe_zones WHERE id = ?', [id]);
}

// Location Tracking
function saveLocation(userId, lat, lng) {
    const id = uuidv4();
    runQuery(
        `INSERT INTO location_history (id, user_id, latitude, longitude) VALUES (?, ?, ?, ?)`,
        [id, userId, lat, lng]
    );
}

function getLocationHistory(userId, limit = 50) {
    return getMany('SELECT * FROM location_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?', [userId, limit]);
}

function createLocationSharing(data) {
    const id = uuidv4();
    const shareToken = data.shareToken || uuidv4();
    runQuery(
        `INSERT INTO location_sharing (id, user_id, shared_with_contact_id, share_token, expires_at) VALUES (?, ?, ?, ?, ?)`,
        [id, data.userId, data.sharedWithContactId, shareToken, data.expiresAt || null]
    );
    return getOne('SELECT * FROM location_sharing WHERE id = ?', [id]);
}

function stopLocationSharing(id) {
    runQuery('UPDATE location_sharing SET is_active = 0 WHERE id = ?', [id]);
    return getOne('SELECT * FROM location_sharing WHERE id = ?', [id]);
}

function getActiveLocationSharing(userId) {
    return getMany('SELECT * FROM location_sharing WHERE user_id = ? AND is_active = 1', [userId]);
}

function getLatestLocation(userId) {
    return getOne('SELECT * FROM location_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [userId]);
}

function getLocationSharingByToken(token) {
    return getOne('SELECT * FROM location_sharing WHERE share_token = ? AND is_active = 1', [token]);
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

function getAllActivities() {
    return getMany('SELECT * FROM activities ORDER BY name ASC').map(formatActivity);
}

function getActivityById(id) {
    return formatActivity(getOne('SELECT * FROM activities WHERE id = ?', [id]));
}

function getActivitiesByCategory(category) {
    return getMany('SELECT * FROM activities WHERE LOWER(category) = LOWER(?) ORDER BY name ASC', [category]).map(formatActivity);
}

function searchActivities(query) {
    const q = `%${(query || '').toLowerCase()}%`;
    return getMany(
        'SELECT * FROM activities WHERE LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(location) LIKE ? OR LOWER(category) LIKE ? OR LOWER(tags) LIKE ?',
        [q, q, q, q, q]
    ).map(formatActivity);
}

// User Preferences
function getUserPreferences(userId) {
    const prefs = getOne('SELECT * FROM user_preferences WHERE user_id = ?', [userId]);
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
        travelStyle: prefs.travel_style || 'cultural',
        budgetRange: prefs.budget_range || 'medium',
        preferredClimate: prefs.preferred_climate || 'temperate',
        dietaryRestrictions: prefs.dietary_restrictions || '[]',
        interests: prefs.interests || '[]',
        preferredLanguages: prefs.preferred_languages || '[]',
        accessibilityNeeds: prefs.accessibility_needs || 0
    };
}

function saveUserPreferences(userId, data) {
    const existing = getOne('SELECT id FROM user_preferences WHERE user_id = ?', [userId]);
    const id = existing ? existing.id : uuidv4();
    runQuery(
        `INSERT OR REPLACE INTO user_preferences (id, user_id, travel_style, budget_range, preferred_climate, dietary_restrictions, interests, preferred_languages, accessibility_needs, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
        [
            id,
            userId,
            data.travelStyle || 'cultural',
            data.budgetRange || 'medium',
            data.preferredClimate || 'temperate',
            data.dietaryRestrictions || '[]',
            data.interests || '[]',
            data.preferredLanguages || '[]',
            data.accessibilityNeeds || 0
        ]
    );
    return getUserPreferences(userId);
}

// Favorites
function getUserFavorites(userId) {
    const rows = getMany(
        `SELECT f.id, f.user_id, f.activity_id, f.notes, f.created_at,
                a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM favorites f
         LEFT JOIN activities a ON f.activity_id = a.id
         WHERE f.user_id = ?
         ORDER BY f.created_at DESC`,
        [userId]
    );
    return rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        activityId: r.activity_id,
        notes: r.notes,
        createdAt: r.created_at,
        activity: {
            id: r.activity_id,
            name: r.name,
            description: r.description,
            category: r.category,
            location: r.location,
            latitude: r.latitude,
            longitude: r.longitude,
            imageUrl: r.image_url,
            averageRating: r.average_rating || 4.5,
            totalReviews: r.total_reviews || 0,
            tags: r.tags
        }
    }));
}

function addFavorite(userId, activityId, notes) {
    const existing = getOne('SELECT id FROM favorites WHERE user_id = ? AND activity_id = ?', [userId, activityId]);
    if (existing) {
        if (notes) runQuery('UPDATE favorites SET notes = ? WHERE id = ?', [notes, existing.id]);
        return existing;
    }
    const id = uuidv4();
    runQuery('INSERT INTO favorites (id, user_id, activity_id, notes) VALUES (?, ?, ?, ?)', [id, userId, activityId, notes || null]);
    return getOne('SELECT * FROM favorites WHERE id = ?', [id]);
}

function removeFavorite(id, userId) {
    runQuery('DELETE FROM favorites WHERE id = ? AND user_id = ?', [id, userId]);
}

function isFavorite(userId, activityId) {
    const fav = getOne('SELECT id FROM favorites WHERE user_id = ? AND activity_id = ?', [userId, activityId]);
    return !!fav;
}

// Travel Journals
function getUserJournals(userId) {
    const rows = getMany('SELECT * FROM travel_journals WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        title: r.title,
        destination: r.destination,
        startDate: r.start_date,
        endDate: r.end_date,
        status: r.status,
        notes: r.notes,
        createdAt: r.created_at
    }));
}

function getJournalById(id) {
    const r = getOne('SELECT * FROM travel_journals WHERE id = ?', [id]);
    if (!r) return null;
    return {
        id: r.id,
        userId: r.user_id,
        title: r.title,
        destination: r.destination,
        startDate: r.start_date,
        endDate: r.end_date,
        status: r.status,
        notes: r.notes,
        createdAt: r.created_at
    };
}

function createJournal(userId, data) {
    const id = uuidv4();
    runQuery(
        'INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, userId, data.title, data.destination || null, data.startDate || null, data.endDate || null, data.status || 'planning', data.notes || null]
    );
    return getJournalById(id);
}

function updateJournal(id, data) {
    runQuery(
        'UPDATE travel_journals SET title = ?, destination = ?, start_date = ?, end_date = ?, status = ?, notes = ? WHERE id = ?',
        [data.title, data.destination || null, data.startDate || null, data.endDate || null, data.status || 'planning', data.notes || null, id]
    );
    return getJournalById(id);
}

function deleteJournal(id) {
    runQuery('DELETE FROM memories WHERE journal_id = ?', [id]);
    runQuery('DELETE FROM travel_journals WHERE id = ?', [id]);
}

// Memories
function getMemoriesByJournal(journalId) {
    const rows = getMany('SELECT * FROM memories WHERE journal_id = ? ORDER BY date DESC, created_at DESC', [journalId]);
    return rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        journalId: r.journal_id,
        title: r.title,
        description: r.description,
        photoUrl: r.photo_url,
        location: r.location,
        latitude: r.latitude,
        longitude: r.longitude,
        mood: r.mood,
        date: r.date
    }));
}

function createMemory(userId, journalId, data) {
    const id = uuidv4();
    runQuery(
        'INSERT INTO memories (id, user_id, journal_id, title, description, photo_url, location, latitude, longitude, mood, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, userId, journalId, data.title, data.description || null, data.photoUrl || null, data.location || null, data.latitude || null, data.longitude || null, data.mood || 'happy', data.date || null]
    );
    return {
        id,
        userId,
        journalId,
        title: data.title,
        description: data.description || null,
        photoUrl: data.photoUrl || null,
        location: data.location || null,
        latitude: data.latitude || null,
        longitude: data.longitude || null,
        mood: data.mood || 'happy',
        date: data.date || null
    };
}

function updateMemory(id, data) {
    runQuery(
        'UPDATE memories SET title = ?, description = ?, photo_url = ?, location = ?, latitude = ?, longitude = ?, mood = ?, date = ? WHERE id = ?',
        [data.title, data.description || null, data.photoUrl || null, data.location || null, data.latitude || null, data.longitude || null, data.mood || 'happy', data.date || null, id]
    );
    const r = getOne('SELECT * FROM memories WHERE id = ?', [id]);
    return {
        id: r.id,
        userId: r.user_id,
        journalId: r.journal_id,
        title: r.title,
        description: r.description,
        photoUrl: r.photo_url,
        location: r.location,
        latitude: r.latitude,
        longitude: r.longitude,
        mood: r.mood,
        date: r.date
    };
}

function deleteMemory(id) {
    runQuery('DELETE FROM memories WHERE id = ?', [id]);
}

// Evaluations
function getUserEvaluations(userId) {
    const rows = getMany(
        `SELECT e.*, a.name, a.description, a.category, a.location, a.image_url
         FROM evaluations e
         LEFT JOIN activities a ON e.activity_id = a.id
         WHERE e.user_id = ?
         ORDER BY e.created_at DESC`,
        [userId]
    );
    return rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        activityId: r.activity_id,
        rating: r.rating,
        comment: r.comment,
        visitedDate: r.visited_date,
        createdAt: r.created_at,
        activity: {
            id: r.activity_id,
            name: r.name,
            description: r.description,
            category: r.category,
            location: r.location,
            imageUrl: r.image_url
        }
    }));
}

function getActivityEvaluations(activityId) {
    const rows = getMany('SELECT * FROM evaluations WHERE activity_id = ? ORDER BY created_at DESC', [activityId]);
    return rows.map(r => ({
        id: r.id,
        userId: r.user_id,
        activityId: r.activity_id,
        rating: r.rating,
        comment: r.comment,
        visitedDate: r.visited_date,
        createdAt: r.created_at
    }));
}

function createEvaluation(userId, data) {
    const id = uuidv4();
    runQuery(
        'INSERT INTO evaluations (id, user_id, activity_id, rating, comment, visited_date) VALUES (?, ?, ?, ?, ?, ?)',
        [id, userId, data.activityId, data.rating, data.comment || null, data.visitedDate || null]
    );
    const stats = getOne('SELECT AVG(rating) as avg_rating, COUNT(*) as total FROM evaluations WHERE activity_id = ?', [data.activityId]);
    if (stats) {
        runQuery('UPDATE activities SET average_rating = ?, total_reviews = ? WHERE id = ?', [stats.avg_rating || 5.0, stats.total || 1, data.activityId]);
    }
    return {
        id,
        userId,
        activityId: data.activityId,
        rating: data.rating,
        comment: data.comment,
        visitedDate: data.visitedDate
    };
}

function deleteEvaluation(id) {
    runQuery('DELETE FROM evaluations WHERE id = ?', [id]);
}

// Recommendations
function getUserRecommendations(userId) {
    const existing = getMany(
        `SELECT r.*, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM recommendations r
         JOIN activities a ON r.activity_id = a.id
         WHERE r.user_id = ?
         ORDER BY r.score DESC`,
        [userId]
    );
    if (existing.length > 0) {
        return existing.map(r => ({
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

function refreshUserRecommendations(userId) {
    runQuery('DELETE FROM recommendations WHERE user_id = ?', [userId]);
    const allActivities = getMany('SELECT * FROM activities LIMIT 8');
    const recs = [];

    for (let i = 0; i < allActivities.length; i++) {
        const act = allActivities[i];
        const id = uuidv4();
        const score = 0.85 + (i % 3) * 0.05;
        let reason = 'Recommandé selon votre style de voyage';
        if (act.category === 'cultural') reason = 'Correspond à votre intérêt pour la culture et l\'histoire';
        else if (act.category === 'nature') reason = 'Idéal pour vos envies d\'évasion et de nature';
        else if (act.category === 'food') reason = 'Incontournable pour vos découvertes gastronomiques';

        runQuery(
            'INSERT INTO recommendations (id, user_id, activity_id, score, reason, context_type, is_seen) VALUES (?, ?, ?, ?, ?, ?, ?)',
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
function getActiveSuggestions(userId) {
    const rows = getMany(
        `SELECT s.*, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating, a.total_reviews, a.tags
         FROM suggestions s
         JOIN activities a ON s.activity_id = a.id
         WHERE s.user_id = ? AND s.is_dismissed = 0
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

function generateSuggestions(userId, triggerType) {
    const act = getOne('SELECT * FROM activities ORDER BY RANDOM() LIMIT 1');
    if (!act) return [];
    const id = uuidv4();
    const message = `Suggestion spéciale : Découvrez ${act.name} à ${act.location || 'proximité'} !`;
    runQuery(
        'INSERT INTO suggestions (id, user_id, activity_id, trigger_type, message, is_dismissed) VALUES (?, ?, ?, ?, ?, 0)',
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

function dismissSuggestion(id) {
    runQuery('UPDATE suggestions SET is_dismissed = 1 WHERE id = ?', [id]);
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
    initDatabase,
    createUser,
    findUserByEmail,
    findUserById,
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
    // Module 3 Exports (Dhia)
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
    dismissSuggestion
};
