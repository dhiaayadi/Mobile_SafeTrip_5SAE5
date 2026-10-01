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
    getRecentFailedAttempts
};
