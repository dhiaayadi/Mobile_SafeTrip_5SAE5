/* ============================================================
   SafeTrip Module 4 - Migration: SQLite (safetrip.db) -> PostgreSQL
   ============================================================ */
require('dotenv').config();
const { Pool } = require('pg');
const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const SQLITE_DB_PATH = path.join(__dirname, 'safetrip.db');

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'safetrip_module4'
});

async function migrate() {
    console.log('🔄 Connecting to PostgreSQL...');
    const client = await pool.connect();

    try {
        console.log('🚀 Creating PostgreSQL tables with relationships...');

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

        // 3. Favorites table (FK -> activities)
        await client.query(`
            CREATE TABLE IF NOT EXISTS favorites (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                activity_id VARCHAR(255) NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_user_activity UNIQUE(user_id, activity_id)
            );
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

        // 6. Evaluations table (FK -> activities)
        await client.query(`
            CREATE TABLE IF NOT EXISTS evaluations (
                id VARCHAR(255) PRIMARY KEY,
                user_id VARCHAR(255) NOT NULL,
                activity_id VARCHAR(255) NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
                rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
                comment TEXT,
                visited_date VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT uq_eval_user_activity UNIQUE(user_id, activity_id)
            );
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

        console.log('✅ PostgreSQL tables and relationships created successfully.');

        // Now migrate data from SQLite if safetrip.db exists
        if (fs.existsSync(SQLITE_DB_PATH)) {
            console.log('📦 Reading data from SQLite safetrip.db...');
            const SQL = await initSqlJs();
            const buffer = fs.readFileSync(SQLITE_DB_PATH);
            const sqliteDb = new SQL.Database(buffer);

            function getAllFromSqlite(table) {
                const res = sqliteDb.exec(`SELECT * FROM ${table}`);
                if (!res || res.length === 0) return [];
                const cols = res[0].columns;
                return res[0].values.map(valRow => {
                    const obj = {};
                    cols.forEach((c, i) => obj[c] = valRow[i]);
                    return obj;
                });
            }

            // A. Activities
            const activities = getAllFromSqlite('activities');
            console.log(`📥 Migrating ${activities.length} activities...`);
            for (const a of activities) {
                await client.query(`
                    INSERT INTO activities (id, name, description, category, location, latitude, longitude, image_url, average_rating, total_reviews, tags)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                    ON CONFLICT (id) DO UPDATE SET
                        name = EXCLUDED.name,
                        description = EXCLUDED.description,
                        category = EXCLUDED.category,
                        location = EXCLUDED.location,
                        latitude = EXCLUDED.latitude,
                        longitude = EXCLUDED.longitude,
                        image_url = EXCLUDED.image_url,
                        average_rating = EXCLUDED.average_rating,
                        total_reviews = EXCLUDED.total_reviews,
                        tags = EXCLUDED.tags
                `, [a.id, a.name, a.description, a.category, a.location, a.latitude, a.longitude, a.image_url, a.average_rating || 0, a.total_reviews || 0, a.tags || '[]']);
            }

            // B. User Preferences
            const preferences = getAllFromSqlite('user_preferences');
            console.log(`📥 Migrating ${preferences.length} user preferences...`);
            for (const p of preferences) {
                await client.query(`
                    INSERT INTO user_preferences (id, user_id, travel_style, budget_range, preferred_climate, dietary_restrictions, interests, preferred_languages, accessibility_needs)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                    ON CONFLICT (user_id) DO UPDATE SET
                        travel_style = EXCLUDED.travel_style,
                        budget_range = EXCLUDED.budget_range,
                        preferred_climate = EXCLUDED.preferred_climate,
                        dietary_restrictions = EXCLUDED.dietary_restrictions,
                        interests = EXCLUDED.interests,
                        preferred_languages = EXCLUDED.preferred_languages,
                        accessibility_needs = EXCLUDED.accessibility_needs
                `, [p.id, p.user_id, p.travel_style, p.budget_range, p.preferred_climate, p.dietary_restrictions, p.interests, p.preferred_languages, p.accessibility_needs || 0]);
            }

            // C. Travel Journals
            const journals = getAllFromSqlite('travel_journals');
            console.log(`📥 Migrating ${journals.length} travel journals...`);
            for (const j of journals) {
                await client.query(`
                    INSERT INTO travel_journals (id, user_id, title, destination, start_date, end_date, status, notes)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    ON CONFLICT (id) DO UPDATE SET
                        title = EXCLUDED.title,
                        destination = EXCLUDED.destination,
                        start_date = EXCLUDED.start_date,
                        end_date = EXCLUDED.end_date,
                        status = EXCLUDED.status,
                        notes = EXCLUDED.notes
                `, [j.id, j.user_id, j.title, j.destination, j.start_date, j.end_date, j.status, j.notes]);
            }

            // D. Memories
            const memories = getAllFromSqlite('memories');
            console.log(`📥 Migrating ${memories.length} memories...`);
            for (const m of memories) {
                await client.query(`
                    INSERT INTO memories (id, user_id, journal_id, title, description, photo_url, location, latitude, longitude, mood, date)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                    ON CONFLICT (id) DO NOTHING
                `, [m.id, m.user_id, m.journal_id, m.title, m.description, m.photo_url, m.location, m.latitude, m.longitude, m.mood, m.date]);
            }

            // E. Favorites
            const favorites = getAllFromSqlite('favorites');
            console.log(`📥 Migrating ${favorites.length} favorites...`);
            for (const f of favorites) {
                await client.query(`
                    INSERT INTO favorites (id, user_id, activity_id, notes)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (user_id, activity_id) DO NOTHING
                `, [f.id, f.user_id, f.activity_id, f.notes]);
            }

            // F. Evaluations
            const evaluations = getAllFromSqlite('evaluations');
            console.log(`📥 Migrating ${evaluations.length} evaluations...`);
            for (const e of evaluations) {
                await client.query(`
                    INSERT INTO evaluations (id, user_id, activity_id, rating, comment, visited_date)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    ON CONFLICT (user_id, activity_id) DO UPDATE SET
                        rating = EXCLUDED.rating,
                        comment = EXCLUDED.comment,
                        visited_date = EXCLUDED.visited_date
                `, [e.id, e.user_id, e.activity_id, e.rating, e.comment, e.visited_date]);
            }

            // G. Recommendations
            const recommendations = getAllFromSqlite('recommendations');
            console.log(`📥 Migrating ${recommendations.length} recommendations...`);
            for (const r of recommendations) {
                await client.query(`
                    INSERT INTO recommendations (id, user_id, activity_id, score, reason, context_type, is_seen)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (id) DO NOTHING
                `, [r.id, r.user_id, r.activity_id, r.score, r.reason, r.context_type, r.is_seen]);
            }

            // H. Suggestions
            const suggestions = getAllFromSqlite('suggestions');
            console.log(`📥 Migrating ${suggestions.length} suggestions...`);
            for (const s of suggestions) {
                await client.query(`
                    INSERT INTO suggestions (id, user_id, activity_id, trigger_type, trigger_data, message, is_dismissed)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (id) DO NOTHING
                `, [s.id, s.user_id, s.activity_id, s.trigger_type, s.trigger_data, s.message, s.is_dismissed]);
            }

            console.log('🎉 Data migration from SQLite to PostgreSQL completed successfully!');
        }

        // Verify counts in PostgreSQL
        const tables = ['activities', 'user_preferences', 'travel_journals', 'memories', 'favorites', 'evaluations', 'recommendations', 'suggestions'];
        console.log('\n📊 Current row counts in PostgreSQL (safetrip_module4):');
        for (const t of tables) {
            const countRes = await client.query(`SELECT COUNT(*) FROM ${t}`);
            console.log(` - ${t}: ${countRes.rows[0].count} rows`);
        }

    } finally {
        client.release();
        await pool.end();
    }
}

migrate().catch(err => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
});

