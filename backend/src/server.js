/**
 * ====================================================
 *  HomeCare Backend Server
 *  Express + PostgreSQL API
 *  No Docker | No Keycloak | JWT Authentication
 * ====================================================
 */
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 5000;

// ── MIDDLEWARE ──────────────────────────────────────────
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ── REQUEST LOGGING ────────────────────────────────────
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ── ROUTES ─────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const providersRoutes = require('./routes/providers');
const bookingsRoutes = require('./routes/bookings');
const disputesRoutes = require('./routes/disputes');
const notificationsRoutes = require('./routes/notifications');
const reviewsRoutes = require('./routes/reviews');
const categoriesRoutes = require('./routes/categories');
const paymentsRoutes = require('./routes/payments');
const chatRoutes = require('./routes/chat');
const adminRoutes = require('./routes/admin');

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/providers', providersRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/disputes', disputesRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/reviews', reviewsRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/admin', adminRoutes);

// ── HEALTH CHECK ───────────────────────────────────────
app.get('/api/health', async (req, res) => {
  try {
    const { pool } = require('./config/database');
    const result = await pool.query('SELECT NOW() as current_time, current_database() as db_name');
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: {
        connected: true,
        name: result.rows[0].db_name,
        serverTime: result.rows[0].current_time,
      },
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: { connected: false, error: error.message },
    });
  }
});

// ── API DOCUMENTATION ENDPOINT ─────────────────────────
app.get('/api', (req, res) => {
  res.json({
    name: 'HomeCare API',
    version: '1.0.0',
    description: 'API Backend pour la plateforme HomeCare',
    endpoints: {
      auth: {
        'POST /api/auth/register': 'Inscription (client ou prestataire)',
        'POST /api/auth/login': 'Connexion avec JWT',
        'GET /api/auth/me': 'Profil utilisateur connecté',
        'POST /api/auth/forgot-password': 'Mot de passe oublié',
        'POST /api/auth/change-password': 'Changer le mot de passe',
      },
      profile: {
        'GET /api/profile': 'Récupérer le profil',
        'PUT /api/profile': 'Mettre à jour le profil',
        'PATCH /api/profile/notifications': 'Préférences de notification',
        'PATCH /api/profile/avatar': 'Mettre à jour l\'avatar',
        'DELETE /api/profile': 'Supprimer le compte',
      },
      providers: {
        'GET /api/providers': 'Liste des prestataires vérifiés',
        'GET /api/providers/:id': 'Profil d\'un prestataire',
        'GET /api/providers/:id/reviews': 'Avis d\'un prestataire',
        'GET /api/providers/:id/availability': 'Disponibilités',
        'GET /api/providers/admin/all': 'Admin: tous les prestataires',
        'PUT /api/providers/:id/verify': 'Admin: vérifier/rejeter',
        'PUT /api/providers/:id/suspend': 'Admin: suspendre',
      },
      bookings: {
        'GET /api/bookings': 'Mes réservations',
        'GET /api/bookings/:id': 'Détails d\'une réservation',
        'POST /api/bookings': 'Créer une réservation',
        'PUT /api/bookings/:id/status': 'Mettre à jour le statut',
      },
      disputes: {
        'GET /api/disputes': 'Mes réclamations',
        'GET /api/disputes/:id': 'Détails d\'une réclamation',
        'POST /api/disputes': 'Créer une réclamation',
        'PUT /api/disputes/:id/investigate': 'Admin: ouvrir enquête',
        'PUT /api/disputes/:id/resolve': 'Admin: résoudre',
        'PUT /api/disputes/:id/close': 'Admin: clôturer',
        'GET /api/disputes/:id/timeline': 'Historique réclamation',
      },
      notifications: {
        'GET /api/notifications': 'Mes notifications',
        'GET /api/notifications/unread-count': 'Nombre non lues',
        'PUT /api/notifications/:id/read': 'Marquer comme lue',
        'PUT /api/notifications/read-all': 'Tout marquer comme lu',
        'DELETE /api/notifications/:id': 'Supprimer',
      },
      reviews: {
        'GET /api/reviews': 'Liste des avis',
        'POST /api/reviews': 'Publier un avis',
      },
      payments: {
        'GET /api/payments': 'Mes paiements',
        'GET /api/payments/:bookingId': 'Paiement d\'une réservation',
        'POST /api/payments': 'Effectuer un paiement (escrow)',
        'PUT /api/payments/:id/release': 'Libérer le paiement',
        'PUT /api/payments/:id/refund': 'Admin: rembourser',
      },
      chat: {
        'GET /api/chat/:bookingId/messages': 'Messages d\'un booking',
        'POST /api/chat/:bookingId/messages': 'Envoyer un message',
        'PUT /api/chat/:bookingId/read': 'Marquer messages comme lus',
      },
      categories: {
        'GET /api/categories': 'Catégories de services',
        'GET /api/categories/:id': 'Détails d\'une catégorie',
      },
      admin: {
        'GET /api/admin/stats': 'Statistiques tableau de bord',
        'GET /api/admin/users': 'Liste des utilisateurs',
        'GET /api/admin/audit-logs': 'Journal d\'audit',
      },
      system: {
        'GET /api/health': 'État du serveur et de la base',
        'GET /api': 'Documentation des endpoints',
      },
    },
    testAccounts: {
      client: { email: 'client@homecare.com', password: 'password123' },
      prestataire: { email: 'pro@homecare.com', password: 'password123' },
      admin: { email: 'admin@homecare.com', password: 'password123' },
    },
  });
});

// ── 404 HANDLER ────────────────────────────────────────
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'Route non trouvée',
    path: req.originalUrl,
    method: req.method,
    hint: 'Visitez GET /api pour voir tous les endpoints disponibles',
  });
});

// ── GLOBAL ERROR HANDLER ───────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Fichier trop volumineux' });
  }

  if (err.code === '23505') {
    return res.status(409).json({ error: 'Cette ressource existe déjà (doublon)' });
  }

  if (err.code === '23503') {
    return res.status(400).json({ error: 'Référence invalide (clé étrangère)' });
  }

  res.status(500).json({
    error: 'Erreur interne du serveur',
    ...(process.env.NODE_ENV === 'development' && { details: err.message }),
  });
});

// ── START SERVER ───────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║        🏠 HomeCare Backend API               ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  🚀 Server running on port ${PORT}              ║`);
  console.log(`║  📡 API:    http://localhost:${PORT}/api          ║`);
  console.log(`║  🏥 Health: http://localhost:${PORT}/api/health   ║`);
  console.log(`║  📋 Docs:   http://localhost:${PORT}/api          ║`);
  console.log('╠══════════════════════════════════════════════╣');
  console.log('║  📧 Test accounts:                           ║');
  console.log('║  Client:      client@homecare.com            ║');
  console.log('║  Prestataire: pro@homecare.com               ║');
  console.log('║  Admin:       admin@homecare.com             ║');
  console.log('║  Password:    password123                    ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;
