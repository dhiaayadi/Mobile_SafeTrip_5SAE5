/* ============================================================
   SafeTrip Module 4 - Express Server (PostgreSQL)
   Experience & Personalized Services
   Port: 8080 | Base Path: /api/module4
   ============================================================ */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const db = require('./database');
const geminiService = require('./geminiService');
const osrmService = require('./osrmService');

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'safetrip-secret-key-change-in-production-2024';
// ============================================
// IMAGE UPLOAD CONFIGURATION
// ============================================

const uploadDirectory = path.join(__dirname, 'uploads', 'memories');

// Create upload directory if it doesn't exist
fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDirectory);
    },

    filename: (req, file, cb) => {
        let extension = path.extname(file.originalname || '').toLowerCase();
        if (!extension || extension === '.') {
            if (file.mimetype === 'image/png') extension = '.png';
            else if (file.mimetype === 'image/webp') extension = '.webp';
            else if (file.mimetype === 'image/gif') extension = '.gif';
            else extension = '.jpg';
        }
        const filename = `memory-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

        cb(null, filename);
    }
});

const upload = multer({
    storage: storage,

    limits: {
        fileSize: 10 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        const isImageExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.heic', ''].includes(ext);
        const isImageMime = (file.mimetype && file.mimetype.startsWith('image/')) || file.mimetype === 'application/octet-stream';

        if (isImageMime || isImageExt) {
            cb(null, true);
        } else {
            cb(new Error('Format image non autorisé. Seules les images sont acceptées.'));
        }
    }
});
// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
// ============================================
// AUTHENTICATION MIDDLEWARE
// ============================================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Token d\'authentification manquant'
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        req.userId = decoded.id || decoded.userId || decoded.sub;
        req.userName = decoded.fullName || decoded.full_name || decoded.name || (decoded.email ? decoded.email.split('@')[0] : null);

        // Keep users table in sync with auth token data
        db.syncUser(decoded).catch(() => { });
        next();
    } catch (err) {
        return res.status(401).json({
            success: false,
            message: 'Jeton invalide ou expiré'
        });
    }
}

// Router for Module 4
const router = express.Router();

// ============================================
// 1. ACTIVITIES ENDPOINTS (Full CRUD)
// ============================================
router.get('/activities', async (req, res) => {
    try {
        const activities = await db.getAllActivities();
        res.json({
            success: true,
            activities,
            count: activities.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/activities/category/:category', async (req, res) => {
    try {
        const activities = await db.getActivitiesByCategory(req.params.category);
        res.json({
            success: true,
            activities,
            count: activities.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/activities/search', async (req, res) => {
    try {
        const query = req.query.q || '';
        const activities = await db.searchActivities(query);
        res.json({
            success: true,
            activities,
            count: activities.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/activities/location', async (req, res) => {
    try {
        const loc = req.query.loc || '';
        const activities = await db.getActivitiesByLocation(loc);
        res.json({
            success: true,
            activities,
            count: activities.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/activities/:id', async (req, res) => {
    try {
        const activity = await db.getActivityById(req.params.id);
        if (!activity) {
            return res.status(404).json({ success: false, message: 'Activité non trouvée' });
        }
        res.json({
            success: true,
            activity
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Admin/CRUD Activities
router.post('/activities', authenticateToken, async (req, res) => {
    try {
        const created = await db.createActivity(req.body);
        res.json({
            success: true,
            message: 'Activité créée avec succès',
            activity: created
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.put('/activities/:id', authenticateToken, async (req, res) => {
    try {
        const updated = await db.updateActivity(req.params.id, req.body);
        res.json({
            success: true,
            message: 'Activité mise à jour',
            activity: updated
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/activities/:id', authenticateToken, async (req, res) => {
    try {
        await db.deleteActivity(req.params.id);
        res.json({
            success: true,
            message: 'Activité supprimée'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 2. USER PREFERENCES ENDPOINTS
// ============================================
router.get('/preferences', authenticateToken, async (req, res) => {
    try {
        const preferences = await db.getPreferencesByUserId(req.userId);
        res.json({
            success: true,
            preferences
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.put('/preferences', authenticateToken, async (req, res) => {
    try {
        const preferences = await db.savePreferences(req.userId, req.body);
        res.json({
            success: true,
            message: 'Préférences enregistrées',
            preferences
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/preferences', authenticateToken, async (req, res) => {
    try {
        const preferences = await db.savePreferences(req.userId, req.body);
        res.json({
            success: true,
            message: 'Préférences enregistrées',
            preferences
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ============================================
// 3. FAVORITES ENDPOINTS
// ============================================
router.get('/favorites', authenticateToken, async (req, res) => {
    try {
        const favorites = await db.getFavoritesByUserId(req.userId);
        res.json({
            success: true,
            favorites,
            count: favorites.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/favorites', authenticateToken, async (req, res) => {
    try {
        const activityId = req.body.activityId || req.body.placeId;
        const notes = req.body.notes;
        if (!activityId) {
            return res.status(400).json({ success: false, message: 'activityId ou placeId requis' });
        }
        const favorite = await db.addFavorite(req.userId, activityId, notes, req.body);
        res.json({
            success: true,
            message: 'Ajouté aux favoris',
            favorite
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/favorites/activity/:activityId', authenticateToken, async (req, res) => {
    try {
        await db.removeFavoriteByActivityId(req.userId, req.params.activityId);
        res.json({
            success: true,
            message: 'Retiré des favoris'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/favorites/:id', authenticateToken, async (req, res) => {
    try {
        await db.removeFavorite(req.userId, req.params.id);
        res.json({
            success: true,
            message: 'Retiré des favoris'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.get('/favorites/check/:activityId', authenticateToken, async (req, res) => {
    try {
        const isFav = await db.isFavorite(req.userId, req.params.activityId);
        res.json({
            success: true,
            isFavorite: isFav
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ============================================
// 4. TRAVEL JOURNALS ENDPOINTS
// ============================================
router.get('/journals', authenticateToken, async (req, res) => {
    try {
        const journals = await db.getJournalsByUserId(req.userId);
        res.json({
            success: true,
            journals,
            count: journals.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/journals/:id', authenticateToken, async (req, res) => {
    try {
        const journal = await db.getJournalById(req.params.id, req.userId);
        res.json({
            success: true,
            journal
        });
    } catch (err) {
        res.status(404).json({ success: false, message: err.message });
    }
});

router.post('/journals', authenticateToken, async (req, res) => {
    try {
        const journal = await db.createJournal(req.userId, req.body);
        res.json({
            success: true,
            message: 'Carnet de voyage créé',
            journal
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.put('/journals/:id', authenticateToken, async (req, res) => {
    try {
        const journal = await db.updateJournal(req.params.id, req.userId, req.body);
        res.json({
            success: true,
            message: 'Carnet de voyage mis à jour',
            journal
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/journals/:id', authenticateToken, async (req, res) => {
    try {
        await db.deleteJournal(req.params.id, req.userId);
        res.json({
            success: true,
            message: 'Carnet de voyage supprimé'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 5. MEMORIES (SOUVENIRS) ENDPOINTS
// ============================================
router.get('/memories/journal/:journalId', authenticateToken, async (req, res) => {
    try {
        const memories = await db.getMemoriesByJournalId(req.params.journalId, req.userId);
        res.json({
            success: true,
            memories,
            count: memories.length
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});
router.post(
    '/memories/journal/:journalId',
    authenticateToken,
    (req, res) => {
        upload.single('image')(req, res, async (err) => {
            if (err) {
                console.error('❌ Multer upload error:', err.message);
                return res.status(400).json({ success: false, message: err.message });
            }
            try {
                const memoryData = {
                    ...req.body,
                    photoUrl: req.file
                        ? `/uploads/memories/${req.file.filename}`
                        : req.body.photoUrl || null
                };

                const memory = await db.createMemory(
                    req.userId,
                    req.params.journalId,
                    memoryData
                );

                res.json({
                    success: true,
                    message: 'Souvenir ajouté',
                    memory
                });
            } catch (dbErr) {
                res.status(400).json({
                    success: false,
                    message: dbErr.message
                });
            }
        });
    }
);

// Upload memory image via Multer (Multipart HTTP)
router.post('/memories/upload', authenticateToken, (req, res) => {
    upload.single('image')(req, res, (err) => {
        if (err) {
            console.error('❌ Multer upload error:', err.message);
            return res.status(400).json({ success: false, message: err.message });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Aucun fichier image fourni.' });
        }
        const photoUrl = `/uploads/memories/${req.file.filename}`;
        res.json({
            success: true,
            photoUrl: photoUrl,
            filename: req.file.filename
        });
    });
});

// Download memory image with attachment disposition
router.get('/memories/download/:filename', (req, res) => {
    try {
        const filename = path.basename(req.params.filename);
        const filePath = path.join(uploadDirectory, filename);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ success: false, message: 'Fichier introuvable.' });
        }
        res.download(filePath, filename);
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/memories/:id', authenticateToken, async (req, res) => {
    try {
        const memory = await db.getMemoryById(req.params.id, req.userId);
        res.json({
            success: true,
            memory
        });
    } catch (err) {
        res.status(404).json({ success: false, message: err.message });
    }
});

router.put('/memories/:id', authenticateToken, async (req, res) => {
    try {
        const memory = await db.updateMemory(req.params.id, req.userId, req.body);
        res.json({
            success: true,
            message: 'Souvenir mis à jour',
            memory
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/memories/:id', authenticateToken, async (req, res) => {
    try {
        await db.deleteMemory(req.params.id, req.userId);
        res.json({
            success: true,
            message: 'Souvenir supprimé'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 6. EVALUATIONS ENDPOINTS
// ============================================
router.get('/evaluations', authenticateToken, async (req, res) => {
    try {
        const evaluations = await db.getEvaluationsByUserId(req.userId);
        res.json({
            success: true,
            evaluations,
            count: evaluations.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/evaluations/activity/:activityId', async (req, res) => {
    try {
        const evaluations = await db.getEvaluationsByActivityId(req.params.activityId);
        res.json({
            success: true,
            evaluations,
            count: evaluations.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ============================================
// GEMINI AI REVIEW INSIGHTS ENDPOINT
// ============================================
router.get('/reviews/insights/:placeId', async (req, res) => {
    try {
        const placeId = req.params.placeId;

        // Récupération des avis réels depuis la source PostgreSQL unifiée (même source que le compteur de lieux)
        const reviews = await db.getReviewsByPlaceId(placeId);

        // Si 0 avis réels dans PostgreSQL, ne génère aucune analyse ni statistique/conseil
        if (!reviews || reviews.length === 0) {
            return res.json({
                success: true,
                placeId,
                reviewsCount: 0,
                hasEnoughReviews: false,
                message: "Pas encore assez d'avis pour générer une analyse",
                insights: null
            });
        }

        const activity = await db.getActivityById(placeId);

        const placeInfo = {
            name: activity?.name || req.query.name || null,
            location: activity?.location || req.query.location || null,
            category: activity?.category || req.query.category || null,
            average_rating: activity?.averageRating || req.query.rating || null
        };

        const insights = await geminiService.generateReviewInsights(placeId, reviews, placeInfo);

        res.json({
            success: true,
            placeId,
            reviewsCount: reviews.length,
            hasEnoughReviews: !!insights,
            insights
        });
    } catch (err) {
        console.error('Error in review insights endpoint:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/evaluations/insights/:placeId', (req, res) => {
    res.redirect(307, `/api/module4/reviews/insights/${encodeURIComponent(req.params.placeId)}`);
});

router.post('/evaluations', authenticateToken, async (req, res) => {
    try {
        const evaluation = await db.createEvaluation(req.userId, req.body, req.userName);
        res.json({
            success: true,
            message: 'Évaluation créée',
            evaluation
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.put('/evaluations/:id', authenticateToken, async (req, res) => {
    try {
        const evaluation = await db.updateEvaluation(req.params.id, req.userId, req.body);
        res.json({
            success: true,
            message: 'Évaluation mise à jour',
            evaluation
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

router.delete('/evaluations/:id', authenticateToken, async (req, res) => {
    try {
        await db.deleteEvaluation(req.params.id, req.userId);
        res.json({
            success: true,
            message: 'Évaluation supprimée'
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 7. RECOMMENDATIONS ENDPOINTS & ENGINE
// ============================================
function calculateRelevanceScore(activity, prefs) {
    let score = 0.5;
    const interests = (prefs.interests || '').toLowerCase();
    const category = (activity.category || '').toLowerCase();

    if (interests.includes(category)) {
        score += 0.2;
    }

    const style = (prefs.travelStyle || 'cultural').toLowerCase();
    if ((style === 'adventure' && (category === 'sport' || category === 'nature')) ||
        (style === 'cultural' && category === 'culture') ||
        (style === 'relax' && category === 'nature') ||
        (style === 'family' && category !== 'nightlife')) {
        score += 0.15;
    }

    if (activity.averageRating && activity.averageRating > 4.0) {
        score += 0.1;
    }

    score += Math.random() * 0.05;
    return Math.min(score, 1.0);
}

function generateRecommendationReason(activity, prefs) {
    const style = prefs.travelStyle || 'cultural';
    const category = (activity.category || '').toLowerCase();

    if ((style === 'adventure' && (category === 'sport' || category === 'nature')) ||
        (style === 'cultural' && category === 'culture')) {
        return `Recommandé pour votre profil ${style}`;
    }
    if (activity.averageRating && activity.averageRating >= 4.5) {
        return `Excellente note (${activity.averageRating.toFixed(1)}/5)`;
    }
    return `Découvrez ${activity.name}`;
}

async function generateUserRecommendations(userId) {
    const prefs = await db.getPreferencesByUserId(userId);
    const activities = await db.getAllActivities();

    const scored = activities.map(act => {
        const score = calculateRelevanceScore(act, prefs);
        const reason = generateRecommendationReason(act, prefs);
        return {
            activityId: act.id,
            score: Math.round(score * 100) / 100,
            reason,
            contextType: 'preference'
        };
    })
        .filter(r => r.score > 0.3)
        .sort((a, b) => b.score - a.score)
        .slice(0, 20);

    return await db.saveRecommendations(userId, scored);
}

router.get('/recommendations', authenticateToken, async (req, res) => {
    try {
        let recommendations = await db.getRecommendationsByUserId(req.userId);
        if (recommendations.length === 0) {
            recommendations = await generateUserRecommendations(req.userId);
        }
        res.json({
            success: true,
            recommendations,
            count: recommendations.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/recommendations/refresh', authenticateToken, async (req, res) => {
    try {
        const recommendations = await generateUserRecommendations(req.userId);
        res.json({
            success: true,
            message: 'Recommandations actualisées',
            recommendations,
            count: recommendations.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.put('/recommendations/:id/seen', authenticateToken, async (req, res) => {
    try {
        const recommendation = await db.markRecommendationAsSeen(req.params.id);
        res.json({
            success: true,
            recommendation
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 8. SMART SUGGESTIONS ENDPOINTS & ENGINE
// ============================================
function matchesTrigger(activity, triggerType) {
    const cat = (activity.category || '').toLowerCase();
    switch (triggerType.toLowerCase()) {
        case 'weather_sunny':
            return cat === 'nature' || cat === 'sport' || cat === 'beach';
        case 'weather_rainy':
            return cat === 'culture' || cat === 'museum' || cat === 'shopping' || cat === 'food' || cat === 'restaurant';
        case 'morning':
            return cat === 'nature' || cat === 'sport' || cat === 'food';
        case 'evening':
            return cat === 'restaurant' || cat === 'nightlife' || cat === 'culture';
        case 'weekend':
        case 'nearby':
        default:
            return true;
    }
}

function generateMessageWithContext(activity, triggerType, distanceKm, temp, condition) {
    const tempStr = (temp !== null && temp !== undefined) ? ` (${Math.round(temp)}°C)` : '';
    switch (triggerType.toLowerCase()) {
        case 'weather_sunny':
            return `☀️ Beau temps ensoleillé${tempStr} ! Profitez-en pour découvrir ${activity.name}`;
        case 'weather_rainy':
            return `🌧️ Temps pluvieux${tempStr} — visitez ${activity.name} bien à l'abri`;
        case 'morning':
            return `🌅 Bon matin ! Commencez votre journée par ${activity.name}`;
        case 'evening':
            return `🌆 Ce soir, profitez de ${activity.name}`;
        case 'weekend':
            return `🎉 Ce weekend : ${activity.name}`;
        case 'nearby':
            return (distanceKm !== null && distanceKm !== undefined)
                ? `📍 À seulement ${distanceKm.toFixed(1)} km de vous : ${activity.name}`
                : `📍 À proximité : ${activity.name}`;
        default:
            return `💡 Suggestion : ${activity.name}`;
    }
}

async function generateSuggestionsInternal(userId, triggerType = 'weekend', triggerDataRaw = '{}') {
    let triggerData = {};
    if (typeof triggerDataRaw === 'string') {
        try { triggerData = JSON.parse(triggerDataRaw); } catch (_) { }
    } else if (typeof triggerDataRaw === 'object' && triggerDataRaw !== null) {
        triggerData = triggerDataRaw;
    }

    const temp = triggerData.temperature !== undefined ? Number(triggerData.temperature) : null;
    const condition = triggerData.condition || '';
    const userLat = triggerData.latitude !== undefined ? Number(triggerData.latitude) : null;
    const userLng = triggerData.longitude !== undefined ? Number(triggerData.longitude) : null;

    const activities = await db.getAllActivities();
    let filtered = activities.filter(a => matchesTrigger(a, triggerType));
    if (filtered.length === 0) filtered = activities;

    if (userLat !== null && userLng !== null && triggerType.toLowerCase() === 'nearby') {
        filtered.sort((a, b) => {
            const dA = calculateHaversineKm(userLat, userLng, a.latitude || userLat, a.longitude || userLng);
            const dB = calculateHaversineKm(userLat, userLng, b.latitude || userLat, b.longitude || userLng);
            return dA - dB;
        });
    }

    const list = filtered.slice(0, 5).map(activity => {
        let dist = null;
        if (userLat !== null && userLng !== null && activity.latitude && activity.longitude) {
            dist = calculateHaversineKm(userLat, userLng, activity.latitude, activity.longitude);
        }
        return {
            userId,
            activityId: activity.id,
            triggerType,
            triggerData: typeof triggerDataRaw === 'string' ? triggerDataRaw : JSON.stringify(triggerDataRaw),
            message: generateMessageWithContext(activity, triggerType, dist, temp, condition)
        };
    });

    return await db.saveSuggestions(list);
}

router.get('/suggestions', authenticateToken, async (req, res) => {
    try {
        let suggestions = await db.getActiveSuggestionsByUserId(req.userId);
        if (suggestions.length === 0) {
            suggestions = await generateSuggestionsInternal(req.userId, 'weekend', '{}');
        }
        res.json({
            success: true,
            suggestions,
            count: suggestions.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.get('/suggestions/all', authenticateToken, async (req, res) => {
    try {
        const suggestions = await db.getAllSuggestionsByUserId(req.userId);
        res.json({
            success: true,
            suggestions,
            count: suggestions.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/suggestions/generate', authenticateToken, async (req, res) => {
    try {
        const { triggerType = 'weekend', triggerData = '{}' } = req.body;
        const suggestions = await generateSuggestionsInternal(req.userId, triggerType, triggerData);
        res.json({
            success: true,
            message: 'Suggestions générées',
            suggestions,
            count: suggestions.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.put('/suggestions/:id/dismiss', authenticateToken, async (req, res) => {
    try {
        const suggestion = await db.dismissSuggestion(req.params.id);
        res.json({
            success: true,
            message: 'Suggestion fermée',
            suggestion
        });
    } catch (err) {
        res.status(400).json({ success: false, message: err.message });
    }
});

// ============================================
// 9. ITINERARY / INTELLIGENT DAY PLANNER
// ============================================
function calculateHaversineKm(lat1, lon1, lat2, lon2) {
    if (lat1 === null || lon1 === null || lat2 === null || lon2 === null ||
        isNaN(lat1) || isNaN(lon1) || isNaN(lat2) || isNaN(lon2)) {
        return 3.0;
    }
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function estimateTravelMinutes(distKm, mode) {
    if (distKm <= 0.05) return 0;
    switch ((mode || 'car').toLowerCase()) {
        case 'walk':
            return Math.max(5, Math.round((distKm / 4.5) * 60));
        case 'transit':
            return Math.max(12, Math.round((distKm / 20.0) * 60) + 8);
        case 'car':
        default:
            return Math.max(8, Math.round((distKm / 30.0) * 60) + 5);
    }
}

function estimateActivityDurationMinutes(category) {
    switch ((category || '').toLowerCase()) {
        case 'museum':
        case 'culture':
            return 90;
        case 'restaurant':
        case 'food':
            return 75;
        case 'nature':
        case 'beach':
        case 'sport':
            return 120;
        case 'shopping':
            return 60;
        default:
            return 60;
    }
}

function getOpeningHoursMinutes(category) {
    switch ((category || '').toLowerCase()) {
        case 'museum':
        case 'culture':
            return [540, 1020]; // 09:00 - 17:00
        case 'restaurant':
        case 'food':
            return [690, 1380]; // 11:30 - 23:00
        case 'shopping':
            return [570, 1200]; // 09:30 - 20:00
        case 'nature':
        case 'beach':
            return [480, 1140]; // 08:00 - 19:00
        case 'sport':
            return [510, 1110]; // 08:30 - 18:30
        default:
            return [480, 1320]; // 08:00 - 22:00
    }
}

function parseTimeToMinutes(str) {
    try {
        const parts = str.trim().split(':');
        return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    } catch (_) {
        return 540; // 09:00
    }
}

function formatMinutesToTime(totalMins) {
    const hours = Math.floor(totalMins / 60) % 24;
    const mins = totalMins % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function getTransportLabel(mode) {
    switch ((mode || 'car').toLowerCase()) {
        case 'walk': return 'à pied';
        case 'transit': return 'en transport';
        case 'car':
        default: return 'en voiture / taxi';
    }
}

router.post('/itinerary/plan', authenticateToken, async (req, res) => {
    try {
        const {
            activityIds = [],
            startTime = '09:00',
            endTime,
            startLocationName = 'Hôtel',
            startLatitude,
            startLongitude,
            transportMode = 'car'
        } = req.body;

        const currentStartMinutes = parseTimeToMinutes(startTime);
        let currentMinutes = currentStartMinutes;
        const endMinutes = endTime ? parseTimeToMinutes(endTime) : null;
        const transport = (transportMode || 'car').toLowerCase();

        // 1. Récupération des vrais lieux choisis par le voyageur (vrais placeId depuis Module 2)
        let selected = [];
        if (activityIds && activityIds.length > 0) {
            for (const id of activityIds) {
                const act = await db.getActivityById(id);
                if (act && !selected.some(s => String(s.id) === String(act.id))) {
                    selected.push(act);
                }
            }
        }

        if (selected.length === 0) {
            return res.json({
                success: false,
                message: 'Veuillez sélectionner au moins un lieu pour planifier votre journée.',
                dayStartTime: startTime,
                dayEndTime: startTime,
                totalActivitiesPlanned: 0,
                totalDistanceKm: 0,
                totalDurationMinutes: 0,
                totalTravelMinutes: 0,
                steps: [],
                routePolyline: [],
                warnings: [],
                excludedActivities: []
            });
        }

        // 2. Coordonnées de départ
        let startLat = startLatitude !== undefined && startLatitude !== null ? Number(startLatitude) : null;
        let startLng = startLongitude !== undefined && startLongitude !== null ? Number(startLongitude) : null;

        if (startLat === null || startLng === null || isNaN(startLat) || isNaN(startLng)) {
            // Centre de Tunis par défaut ou proximité du premier lieu
            if (selected.length > 0 && selected[0].latitude) {
                startLat = selected[0].latitude - 0.015;
                startLng = selected[0].longitude - 0.015;
            } else {
                startLat = 36.8065;
                startLng = 10.1815;
            }
        }

        const startPoint = {
            name: startLocationName,
            latitude: startLat,
            longitude: startLng
        };

        // 3. Calcul de la matrice des distances et durées réelles via OSRM
        const allPointsForMatrix = [
            startPoint,
            ...selected.map(p => ({
                id: p.id,
                name: p.name,
                latitude: p.latitude || startLat,
                longitude: p.longitude || startLng
            }))
        ];

        let osrmMatrix = null;
        try {
            osrmMatrix = await osrmService.calculateOsrmMatrix(allPointsForMatrix);
        } catch (osrmErr) {
            console.warn('⚠️ OSRM Matrix indisponible, utilisation du calcul de secours:', osrmErr.message);
        }

        // 4. Transmission à Gemini AI pour organiser intelligemment le planning
        const geminiOptimization = await geminiService.optimizeItineraryWithGemini({
            places: selected,
            startLocation: startPoint,
            startTime,
            endTime,
            transportMode: transport,
            osrmMatrix
        });

        // 5. Ordonnancement des lieux selon le résultat de Gemini / optimisation
        const orderedPlaceIds = geminiOptimization.orderedPlaceIds || selected.map(s => String(s.id));
        let orderedPlaces = [];
        for (const pid of orderedPlaceIds) {
            const found = selected.find(s => String(s.id) === String(pid));
            if (found && !orderedPlaces.includes(found)) {
                orderedPlaces.push(found);
            }
        }
        for (const s of selected) {
            if (!orderedPlaces.includes(s) && !(geminiOptimization.excludedPlaceIds || []).includes(String(s.id))) {
                orderedPlaces.push(s);
            }
        }

        // 6. Filtrage intelligent avec respect strict de la plage horaire et du retour au départ
        const excluded = [...(geminiOptimization.excludedPlaceIds || [])];
        const warnings = [];
        const keptPlaces = [];

        let simMinutes = currentStartMinutes;
        let simLat = startLat;
        let simLng = startLng;

        for (const place of orderedPlaces) {
            const actLat = place.latitude || simLat;
            const actLng = place.longitude || simLng;

            // Trajet estimé vers ce lieu
            let travelMins = 0;
            if (osrmMatrix && osrmMatrix.durations) {
                // Trouver les indices dans allPointsForMatrix
                const fromIdx = allPointsForMatrix.findIndex(p => Math.abs((p.latitude || 0) - simLat) < 0.001 && Math.abs((p.longitude || 0) - simLng) < 0.001);
                const toIdx = allPointsForMatrix.findIndex(p => String(p.id) === String(place.id));
                if (fromIdx >= 0 && toIdx >= 0 && osrmMatrix.durations[fromIdx] && osrmMatrix.durations[fromIdx][toIdx]) {
                    travelMins = Math.max(1, Math.round(osrmMatrix.durations[fromIdx][toIdx] / 60));
                }
            }
            if (!travelMins) {
                const dist = osrmService.calculateHaversineKm(simLat, simLng, actLat, actLng);
                travelMins = osrmService.estimateTravelMinutes(dist, transport);
            }

            let arrivalMins = simMinutes + travelMins;
            const [openMins, closeMins] = getOpeningHoursMinutes(place.category);
            let waitMins = 0;

            if (arrivalMins < openMins) {
                waitMins = openMins - arrivalMins;
                arrivalMins = openMins;
            }

            // Lieu fermé à l'arrivée
            if (arrivalMins >= closeMins) {
                excluded.push(`${place.name} : lieu fermé à votre heure d'arrivée (${formatMinutesToTime(arrivalMins)}, fermeture à ${formatMinutesToTime(closeMins)})`);
                continue;
            }

            // Durée authentique de visite (non raccourcie)
            const visitMins = estimateActivityDurationMinutes(place.category);
            const departureMins = arrivalMins + visitMins;

            // Trajet de retour au point de départ depuis ce lieu
            let returnMins = 0;
            if (osrmMatrix && osrmMatrix.durations) {
                const placeIdx = allPointsForMatrix.findIndex(p => String(p.id) === String(place.id));
                if (placeIdx >= 0 && osrmMatrix.durations[placeIdx] && osrmMatrix.durations[placeIdx][0]) {
                    returnMins = Math.max(1, Math.round(osrmMatrix.durations[placeIdx][0] / 60));
                }
            }
            if (!returnMins) {
                const retDist = osrmService.calculateHaversineKm(actLat, actLng, startLat, startLng);
                returnMins = osrmService.estimateTravelMinutes(retDist, transport);
            }

            const totalProjectedFinish = departureMins + returnMins;

            // RÈGLE STRICTE : Le trajet retour doit se terminer AVANT ou À l'heure de fin fixée
            if (endMinutes !== null && totalProjectedFinish > endMinutes) {
                const endStr = formatMinutesToTime(endMinutes);
                const retStr = formatMinutesToTime(totalProjectedFinish);
                excluded.push(`${place.name} : non réalisable avant ${endStr}. Le trajet et la visite normale (${visitMins} min) décaleraient votre retour au départ à ${retStr}.`);
                continue;
            }

            keptPlaces.push({
                place,
                waitMins,
                visitMins,
                openMins,
                closeMins
            });

            simMinutes = departureMins;
            simLat = actLat;
            simLng = actLng;
        }

        // 7. Calcul du tracé routier réel multi-étapes OSRM sur les lieux retenus
        const fullRoutePoints = [
            startPoint,
            ...keptPlaces.map(k => ({
                latitude: k.place.latitude || startLat,
                longitude: k.place.longitude || startLng
            })),
            startPoint // Retour au départ
        ];

        let osrmRouteResult = null;
        if (keptPlaces.length > 0) {
            try {
                osrmRouteResult = await osrmService.calculateOsrmRoute(fullRoutePoints, transport);
            } catch (err) {
                console.warn('⚠️ Calcul du tracé OSRM échoué:', err.message);
            }
        }

        // 8. Construction des étapes chronologiques avec durées et distances réelles
        const steps = [];
        let stepCounter = 1;
        let totalDistance = 0.0;
        let totalTravelTime = 0;
        currentMinutes = currentStartMinutes;
        let currentLat = startLat;
        let currentLng = startLng;

        // Étape 1 : Départ
        steps.push({
            stepNumber: stepCounter++,
            startTime: formatMinutesToTime(currentMinutes),
            endTime: formatMinutesToTime(currentMinutes),
            type: 'departure',
            title: `Départ : ${startLocationName}`,
            description: 'Début de votre journée d\'exploration SafeTrip',
            location: startLocationName,
            latitude: startLat,
            longitude: startLng,
            distanceKm: 0.0,
            durationMinutes: 0
        });

        for (let i = 0; i < keptPlaces.length; i++) {
            const { place, waitMins, visitMins, openMins, closeMins } = keptPlaces[i];
            const actLat = place.latitude || currentLat;
            const actLng = place.longitude || currentLng;

            // Distance et durée réelles OSRM
            let legDistance = 0.0;
            let travelDuration = 0;

            if (osrmRouteResult && osrmRouteResult.legs && osrmRouteResult.legs[i]) {
                legDistance = osrmRouteResult.legs[i].distanceKm;
                travelDuration = osrmRouteResult.legs[i].durationMinutes;
            } else {
                legDistance = osrmService.calculateHaversineKm(currentLat, currentLng, actLat, actLng);
                travelDuration = osrmService.estimateTravelMinutes(legDistance, transport);
            }

            let arrivalMinutes = currentMinutes + travelDuration;
            let stepWarning = null;

            if (waitMins > 0) {
                stepWarning = `Ouverture à ${formatMinutesToTime(openMins)} (attente de ${waitMins} min)`;
                arrivalMinutes = openMins;
            }

            let departureMinutes = arrivalMinutes + visitMins;

            // Étape de trajet réel OSRM
            steps.push({
                stepNumber: stepCounter++,
                startTime: formatMinutesToTime(currentMinutes),
                endTime: formatMinutesToTime(currentMinutes + travelDuration),
                type: 'travel',
                title: `Trajet vers ${place.name}`,
                description: `Distance : ${legDistance.toFixed(1)} km (${getTransportLabel(transport)}, env. ${travelDuration} min)`,
                distanceKm: Math.round(legDistance * 10) / 10,
                durationMinutes: travelDuration
            });

            totalDistance += legDistance;
            totalTravelTime += travelDuration;

            const isMeal = place.category && ['restaurant', 'food'].includes(place.category.toLowerCase());
            const stepType = isMeal ? 'meal' : 'activity';

            // Étape de visite
            steps.push({
                stepNumber: stepCounter++,
                startTime: formatMinutesToTime(arrivalMinutes),
                endTime: formatMinutesToTime(departureMinutes),
                type: stepType,
                title: place.name,
                description: place.description || '',
                activityId: String(place.id),
                category: place.category,
                location: place.location || place.address || '',
                imageUrl: place.imageUrl,
                latitude: actLat,
                longitude: actLng,
                distanceKm: Math.round(legDistance * 10) / 10,
                durationMinutes: visitMins,
                warning: stepWarning,
                openingTime: formatMinutesToTime(openMins),
                closingTime: formatMinutesToTime(closeMins)
            });

            currentMinutes = departureMinutes;
            currentLat = actLat;
            currentLng = actLng;
        }

        // Étape de retour au départ avec OSRM
        let returnDist = 0.0;
        let returnTime = 0;
        const lastLegIdx = keptPlaces.length;

        if (osrmRouteResult && osrmRouteResult.legs && osrmRouteResult.legs[lastLegIdx]) {
            returnDist = osrmRouteResult.legs[lastLegIdx].distanceKm;
            returnTime = osrmRouteResult.legs[lastLegIdx].durationMinutes;
        } else {
            returnDist = osrmService.calculateHaversineKm(currentLat, currentLng, startLat, startLng);
            returnTime = osrmService.estimateTravelMinutes(returnDist, transport);
        }

        steps.push({
            stepNumber: stepCounter++,
            startTime: formatMinutesToTime(currentMinutes),
            endTime: formatMinutesToTime(currentMinutes + returnTime),
            type: 'return',
            title: `Retour : ${startLocationName}`,
            description: `Fin de journée. Trajet retour : ${returnDist.toFixed(1)} km (${returnTime} min)`,
            location: startLocationName,
            latitude: startLat,
            longitude: startLng,
            distanceKm: Math.round(returnDist * 10) / 10,
            durationMinutes: returnTime
        });

        totalDistance += returnDist;
        totalTravelTime += returnTime;
        const finalMinutes = currentMinutes + returnTime;
        const totalDayMinutes = finalMinutes - currentStartMinutes;

        const plannedActivities = steps.filter(s => s.type === 'activity' || s.type === 'meal').length;

        // Mise à jour personnalisée du résumé Gemini si des lieux ont été exclus pour respecter le temps
        let finalSummary = geminiOptimization.daySummary;
        if (excluded.length > 0) {
            finalSummary = `${plannedActivities} lieu(x) planifié(s) avec succès. ${excluded.length} lieu(x) ont été exclus pour garantir votre retour avant ${endTime || 'la fin de journée'}.`;
        }

        res.json({
            success: true,
            message: 'Itinéraire chronologique généré avec succès !',
            dayStartTime: startTime,
            dayEndTime: formatMinutesToTime(finalMinutes),
            totalActivitiesPlanned: plannedActivities,
            totalDistanceKm: Math.round(totalDistance * 10) / 10,
            totalDurationMinutes: totalDayMinutes,
            totalTravelMinutes: totalTravelTime,
            steps,
            routePolyline: osrmRouteResult?.polyline || [],
            warnings,
            excludedActivities: excluded,
            daySummary: finalSummary,
            aiRecommendations: geminiOptimization.recommendations || [
                'Les trajets et temps de route sont mesurés avec précision par le moteur OSRM.',
                'Tous les horaires sont calculés pour vous garantir un retour à l\'heure sans stress.'
            ],
            source: geminiOptimization.source
        });
    } catch (err) {
        console.error('Error in itinerary plan endpoint:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// Sauvegarder un planning dans PostgreSQL
router.post('/itinerary/save', authenticateToken, async (req, res) => {
    try {
        const saved = await db.saveDayPlan(req.userId, req.body);
        res.json({
            success: true,
            message: 'Planning de journée enregistré avec succès !',
            plan: saved
        });
    } catch (err) {
        console.error('Error saving day plan:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// Récupérer les plannings enregistrés par l'utilisateur connecté
router.get('/itinerary/saved', authenticateToken, async (req, res) => {
    try {
        const plans = await db.getDayPlansByUserId(req.userId);
        res.json({
            success: true,
            plans,
            count: plans.length
        });
    } catch (err) {
        console.error('Error fetching saved day plans:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// Récupérer un planning spécifique
router.get('/itinerary/saved/:id', authenticateToken, async (req, res) => {
    try {
        const plan = await db.getDayPlanById(req.params.id, req.userId);
        if (!plan) {
            return res.status(404).json({ success: false, message: 'Planning non trouvé' });
        }
        res.json({ success: true, plan });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Mettre à jour le statut d'un planning ("Planifié" -> "En cours" -> "Terminé")
router.patch('/itinerary/saved/:id/status', authenticateToken, async (req, res) => {
    try {
        const { status } = req.body;
        if (!status) {
            return res.status(400).json({ success: false, message: 'Statut requis' });
        }
        const updated = await db.updateDayPlanStatus(req.params.id, req.userId, status);
        if (!updated) {
            return res.status(404).json({ success: false, message: 'Planning non trouvé' });
        }
        res.json({ success: true, plan: updated });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Supprimer un planning enregistré
router.delete('/itinerary/saved/:id', authenticateToken, async (req, res) => {
    try {
        await db.deleteDayPlan(req.params.id, req.userId);
        res.json({ success: true, message: 'Planning supprimé' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Mount router under /api/module4
app.use('/api/module4', router);

// Root / health check
app.get('/', (req, res) => {
    res.json({
        status: 'online',
        service: 'SafeTrip Module 4 - Experience & Personalized Services (Node.js + PostgreSQL)',
        database: 'PostgreSQL',
        version: '2.0.0',
        port: PORT
    });
});

app.get('/health', async (req, res) => {
    try {
        const dbRes = await db.pool.query('SELECT NOW() as current_time');
        res.json({
            status: 'healthy',
            module: 4,
            database: 'connected (PostgreSQL)',
            dbTime: dbRes.rows[0].current_time,
            timestamp: new Date().toISOString()
        });
    } catch (err) {
        res.status(500).json({ status: 'unhealthy', error: err.message });
    }
});

// Initialize database schema and start server
db.initDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`
┌────────────────────────────────────────────────────────┐
│  SafeTrip Module 4 Backend (Node.js + PostgreSQL)      │
│  Experience & Personalized Services                    │
├────────────────────────────────────────────────────────┤
│  🚀 Server running on: http://localhost:${PORT}        │
│  🔗 Module 4 API Base: http://localhost:${PORT}/api/module4 │
│  🐘 Database: PostgreSQL (${process.env.DB_NAME || 'safetrip_module4'})            │
└────────────────────────────────────────────────────────┘
        `);
    });
}).catch(err => {
    console.error('❌ Failed to initialize database:', err);
    process.exit(1);
});
