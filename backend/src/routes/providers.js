const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, optionalAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/providers
 * List all verified providers (public, with optional auth for distance)
 */
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { specialty, city, minRating, page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.is_verified
      FROM providers p
      JOIN users u ON p.id = u.id
      WHERE p.status = 'verified'
    `;
    let countQuery = `
      SELECT COUNT(*) FROM providers p
      JOIN users u ON p.id = u.id
      WHERE p.status = 'verified'
    `;
    const params = [];

    if (specialty) {
      params.push(specialty);
      query += ` AND (p.specialty = $${params.length} OR $${params.length} = ANY(p.specialties))`;
      countQuery += ` AND (p.specialty = $${params.length} OR $${params.length} = ANY(p.specialties))`;
    }

    if (city) {
      params.push(`%${city}%`);
      query += ` AND p.location_city ILIKE $${params.length}`;
      countQuery += ` AND p.location_city ILIKE $${params.length}`;
    }

    if (minRating) {
      params.push(parseFloat(minRating));
      query += ` AND p.rating >= $${params.length}`;
      countQuery += ` AND p.rating >= $${params.length}`;
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (u.first_name ILIKE $${params.length} OR u.last_name ILIKE $${params.length} OR p.business_name ILIKE $${params.length} OR p.specialty ILIKE $${params.length})`;
      countQuery += ` AND (u.first_name ILIKE $${params.length} OR u.last_name ILIKE $${params.length} OR p.business_name ILIKE $${params.length} OR p.specialty ILIKE $${params.length})`;
    }

    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    query += ` ORDER BY p.rating DESC, p.completed_jobs DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    const providers = result.rows.map(formatProvider);

    res.json({
      providers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error('Get providers error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/providers/:id
 * Get single provider's public profile
 */
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.is_verified
      FROM providers p
      JOIN users u ON p.id = u.id
      WHERE p.id = $1
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Prestataire non trouvé' });
    }

    const provider = formatProvider(result.rows[0]);

    // Get reviews
    const reviewsResult = await pool.query(`
      SELECT r.*, u.first_name || ' ' || u.last_name as author_name, u.avatar_url as author_avatar
      FROM reviews r
      LEFT JOIN users u ON r.client_id = u.id
      WHERE r.provider_id = $1
      ORDER BY r.created_at DESC
      LIMIT 20
    `, [req.params.id]);

    provider.reviews = reviewsResult.rows.map(r => ({
      id: r.id,
      bookingId: r.booking_id,
      authorName: r.author_name,
      authorAvatar: r.author_avatar,
      rating: r.rating,
      date: r.created_at,
      comment: r.comment,
      photos: r.photos || [],
      serviceCategory: r.service_category,
      createdAt: r.created_at,
    }));

    // Get documents (only show approved docs publicly)
    const docsResult = await pool.query(
      "SELECT type, status FROM provider_documents WHERE provider_id = $1 AND status = 'approved'",
      [req.params.id]
    );

    provider.documents = {
      idCardVerified: docsResult.rows.some(d => d.type === 'identity'),
      insuranceVerified: docsResult.rows.some(d => d.type === 'insurance'),
      certificateVerified: docsResult.rows.some(d => d.type === 'diploma' || d.type === 'certification'),
      kbisVerified: docsResult.rows.some(d => d.type === 'kbis'),
    };

    res.json({ provider });

  } catch (error) {
    console.error('Get provider error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/providers/:id/reviews
 * Get reviews for a provider
 */
router.get('/:id/reviews', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const countResult = await pool.query(
      'SELECT COUNT(*) FROM reviews WHERE provider_id = $1',
      [req.params.id]
    );

    const result = await pool.query(`
      SELECT r.*, u.first_name || ' ' || u.last_name as author_name, u.avatar_url as author_avatar
      FROM reviews r
      LEFT JOIN users u ON r.client_id = u.id
      WHERE r.provider_id = $1
      ORDER BY r.created_at DESC
      LIMIT $2 OFFSET $3
    `, [req.params.id, parseInt(limit), parseInt(offset)]);

    const reviews = result.rows.map(r => ({
      id: r.id,
      bookingId: r.booking_id,
      authorName: r.author_name,
      authorAvatar: r.author_avatar,
      clientId: r.client_id,
      providerId: r.provider_id,
      rating: r.rating,
      date: r.created_at,
      comment: r.comment,
      photos: r.photos || [],
      serviceCategory: r.service_category,
      createdAt: r.created_at,
    }));

    res.json({
      reviews,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
      },
    });

  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/providers/:id/availability
 * Get provider availability and working hours
 */
router.get('/:id/availability', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT working_hours FROM providers WHERE id = $1',
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Prestataire non trouvé' });
    }

    res.json({
      workingHours: result.rows[0].working_hours || {},
    });

  } catch (error) {
    console.error('Get availability error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================================
// ADMIN: Provider Management
// ============================================================

/**
 * GET /api/providers/admin/all
 * Admin: Get all providers (including pending/rejected)
 */
router.get('/admin/all', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT p.*, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.is_verified
      FROM providers p JOIN users u ON p.id = u.id
    `;
    let params = [];

    if (status && status !== 'all') {
      query += ' WHERE p.status = $1';
      params.push(status);
    }

    query += ` ORDER BY p.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);
    const providers = result.rows.map(formatProvider);

    res.json({ providers });

  } catch (error) {
    console.error('Admin get providers error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/providers/:id/verify
 * Admin: Verify/reject a provider
 */
router.put('/:id/verify', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body; // 'verified' or 'rejected'

    if (!['verified', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const result = await pool.query(`
      UPDATE providers SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *
    `, [status, req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Prestataire non trouvé' });
    }

    // Update user verification status
    if (status === 'verified') {
      await pool.query('UPDATE users SET is_verified = true WHERE id = $1', [req.params.id]);
    }

    // Notify provider
    await pool.query(`
      INSERT INTO notifications (user_id, title, message, type, icon)
      VALUES ($1, $2, $3, 'system', $4)
    `, [
      req.params.id,
      status === 'verified' ? 'Profil vérifié ✅' : 'Vérification refusée ❌',
      status === 'verified'
        ? 'Félicitations ! Votre profil a été vérifié. Vous pouvez maintenant recevoir des demandes.'
        : 'Votre demande de vérification a été refusée. Veuillez vérifier vos documents.',
      status === 'verified' ? '✅' : '❌',
    ]);

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'provider.verify', 'provider', $2, $3)
    `, [req.user.id, req.params.id, JSON.stringify({ status })]);

    res.json({ message: `Prestataire ${status}`, provider: formatProvider(result.rows[0]) });

  } catch (error) {
    console.error('Verify provider error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/providers/:id/suspend
 * Admin: Suspend a provider
 */
router.put('/:id/suspend', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE providers SET status = 'suspended', updated_at = NOW() WHERE id = $1 RETURNING *
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Prestataire non trouvé' });
    }

    await pool.query(`
      INSERT INTO notifications (user_id, title, message, type, icon)
      VALUES ($1, 'Compte suspendu', 'Votre compte a été suspendu par l''administrateur. Contactez le support pour plus d''informations.', 'system', '🚫')
    `, [req.params.id]);

    res.json({ message: 'Prestataire suspendu' });

  } catch (error) {
    console.error('Suspend provider error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================================
// HELPER
// ============================================================

function formatProvider(row) {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    name: `${row.first_name} ${row.last_name}`,
    email: row.email,
    phone: row.phone,
    role: 'prestataire',
    avatar: row.avatar_url,
    avatarUrl: row.avatar_url,
    isVerified: row.is_verified,
    businessName: row.business_name,
    title: row.title,
    bio: row.bio,
    specialty: row.specialty,
    specialties: row.specialties || [],
    hourlyRate: parseFloat(row.hourly_rate),
    rating: parseFloat(row.rating),
    reviewsCount: row.reviews_count,
    trustScore: parseFloat(row.trust_score),
    responseTime: row.response_time,
    completedJobs: row.completed_jobs,
    status: row.status,
    badges: row.badges || [],
    verified: row.status === 'verified',
    location: row.latitude ? {
      latitude: parseFloat(row.latitude),
      longitude: parseFloat(row.longitude),
      address: row.location_address,
      city: row.location_city,
    } : undefined,
    workingHours: row.working_hours || {},
    distance: row.distance || undefined,
    createdAt: row.created_at,
  };
}

module.exports = router;
