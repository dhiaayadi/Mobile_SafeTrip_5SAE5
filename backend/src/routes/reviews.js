const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/reviews
 * Get reviews (for current user's provider profile, or all for admin)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { providerId, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT r.*, 
        u.first_name || ' ' || u.last_name as author_name, 
        u.avatar_url as author_avatar
      FROM reviews r
      LEFT JOIN users u ON r.client_id = u.id
    `;
    let params = [];

    if (providerId) {
      params.push(providerId);
      query += ` WHERE r.provider_id = $${params.length}`;
    } else if (req.user.role === 'prestataire') {
      params.push(req.user.id);
      query += ` WHERE r.provider_id = $${params.length}`;
    }

    const countQuery = query.replace('SELECT r.*, \n        u.first_name || \' \' || u.last_name as author_name, \n        u.avatar_url as author_avatar\n      FROM', 'SELECT COUNT(*) FROM').replace('LEFT JOIN users u ON r.client_id = u.id', '');
    
    query += ` ORDER BY r.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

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

    res.json({ reviews });

  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/reviews
 * Create a new review (client only, for a completed booking)
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { bookingId, providerId, rating, comment, photos, serviceCategory } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'La note doit être entre 1 et 5' });
    }

    if (!comment || comment.trim().length === 0) {
      return res.status(400).json({ error: 'Le commentaire est obligatoire' });
    }

    // If bookingId provided, verify the booking belongs to this client and is completed
    if (bookingId) {
      const bookingResult = await pool.query(
        "SELECT * FROM bookings WHERE id = $1 AND client_id = $2 AND status = 'completed'",
        [bookingId, req.user.id]
      );
      if (bookingResult.rowCount === 0) {
        return res.status(400).json({ error: 'Réservation invalide ou non terminée' });
      }

      // Check if already reviewed
      const existingReview = await pool.query(
        'SELECT id FROM reviews WHERE booking_id = $1 AND client_id = $2',
        [bookingId, req.user.id]
      );
      if (existingReview.rowCount > 0) {
        return res.status(409).json({ error: 'Vous avez déjà laissé un avis pour cette réservation' });
      }
    }

    const result = await pool.query(`
      INSERT INTO reviews (booking_id, client_id, provider_id, rating, comment, photos, service_category)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      bookingId || null, req.user.id, providerId || null,
      rating, comment.trim(), photos || null, serviceCategory || null,
    ]);

    const review = result.rows[0];

    // Update provider's average rating and review count
    if (providerId) {
      await pool.query(`
        UPDATE providers SET
          rating = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE provider_id = $1),
          reviews_count = (SELECT COUNT(*) FROM reviews WHERE provider_id = $1),
          updated_at = NOW()
        WHERE id = $1
      `, [providerId]);

      // Notify provider
      const clientName = await pool.query(
        "SELECT first_name || ' ' || last_name as name FROM users WHERE id = $1",
        [req.user.id]
      );
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, 'Nouvel avis reçu', $2, 'review', '/provider/reviews', '⭐')
      `, [
        providerId,
        `${clientName.rows[0]?.name || 'Un client'} vous a attribué ${rating}/5 étoiles`,
      ]);
    }

    res.status(201).json({
      message: 'Avis publié avec succès',
      review: {
        id: review.id,
        bookingId: review.booking_id,
        clientId: review.client_id,
        providerId: review.provider_id,
        rating: review.rating,
        comment: review.comment,
        photos: review.photos || [],
        serviceCategory: review.service_category,
        createdAt: review.created_at,
      },
    });

  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Erreur lors de la publication de l\'avis' });
  }
});

module.exports = router;
