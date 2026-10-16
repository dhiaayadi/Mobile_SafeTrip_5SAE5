const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/bookings
 * Get bookings for current user (client sees their bookings, provider sees assigned bookings)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query;
    let countQuery;
    let params = [];

    if (req.user.role === 'admin') {
      query = 'SELECT * FROM bookings';
      countQuery = 'SELECT COUNT(*) FROM bookings';
    } else if (req.user.role === 'prestataire') {
      query = 'SELECT * FROM bookings WHERE provider_id = $1';
      countQuery = 'SELECT COUNT(*) FROM bookings WHERE provider_id = $1';
      params.push(req.user.id);
    } else {
      query = 'SELECT * FROM bookings WHERE client_id = $1';
      countQuery = 'SELECT COUNT(*) FROM bookings WHERE client_id = $1';
      params.push(req.user.id);
    }

    if (status && status !== 'all') {
      const statusParam = params.length + 1;
      query += ` ${params.length > 0 ? 'AND' : 'WHERE'} status = $${statusParam}`;
      countQuery += ` ${params.length > 0 ? 'AND' : 'WHERE'} status = $${statusParam}`;
      params.push(status);
    }

    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    // Enrich bookings with client/provider info
    const bookings = [];
    for (const b of result.rows) {
      const booking = await enrichBooking(b);
      bookings.push(booking);
    }

    res.json({
      bookings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/bookings/:id
 * Get single booking details
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bookings WHERE id = $1 OR reference_number = $1', [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }

    const booking = await enrichBooking(result.rows[0]);

    // Get timeline
    const timelineResult = await pool.query(
      'SELECT * FROM booking_timeline WHERE booking_id = $1 ORDER BY timestamp ASC',
      [result.rows[0].id]
    );

    booking.timeline = timelineResult.rows.map(t => ({
      status: t.status,
      title: t.title,
      timestamp: t.timestamp,
      description: t.description,
      completed: t.completed,
      current: t.is_current,
    }));

    res.json({ booking });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/bookings
 * Create a new booking
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      serviceCategory, serviceIcon, description, urgency,
      scheduledDate, scheduledTime, address, notes,
      providerId, basePrice, urgencyFee, platformFee, discount, total,
    } = req.body;

    if (!serviceCategory || !description || !address) {
      return res.status(400).json({ error: 'Catégorie, description et adresse sont obligatoires' });
    }

    // Generate reference number
    const refNumber = `HC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const result = await pool.query(`
      INSERT INTO bookings (
        reference_number, client_id, provider_id,
        service_category, service_icon, description, urgency,
        scheduled_date, scheduled_time, address, notes,
        base_price, urgency_fee, platform_fee, discount, total,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'pending')
      RETURNING *
    `, [
      refNumber, req.user.id, providerId || null,
      serviceCategory, serviceIcon || '🔧', description, urgency || 'normal',
      scheduledDate || null, scheduledTime || null, address, notes || null,
      basePrice || 0, urgencyFee || 0, platformFee || 0, discount || 0, total || 0,
    ]);

    const booking = result.rows[0];

    // Create initial timeline step
    await pool.query(`
      INSERT INTO booking_timeline (booking_id, status, title, description, completed, is_current)
      VALUES ($1, 'pending', 'Demande envoyée', 'Votre demande a été soumise avec succès', true, true)
    `, [booking.id]);

    // Notify provider if specified
    if (providerId) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, 'Nouvelle demande de service', $2, 'booking', $3, '📋')
      `, [
        providerId,
        `Nouvelle demande de ${serviceCategory} - ${refNumber}`,
        `/bookings/${booking.id}`,
      ]);
    }

    const enriched = await enrichBooking(booking);

    res.status(201).json({
      message: 'Réservation créée avec succès',
      booking: enriched,
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de la réservation' });
  }
});

/**
 * PUT /api/bookings/:id/status
 * Update booking status
 */
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'provider_en_route', 'provider_arrived', 'in_progress', 'completed', 'cancelled'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const result = await pool.query(`
      UPDATE bookings SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *
    `, [status, req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }

    const booking = result.rows[0];

    // Update timeline
    const statusTitles = {
      pending: 'Demande envoyée',
      confirmed: 'Réservation confirmée',
      provider_en_route: 'En route',
      provider_arrived: 'Arrivé',
      in_progress: 'En cours',
      completed: 'Terminée',
      cancelled: 'Annulée',
    };

    // Mark current timeline steps as completed
    await pool.query(`
      UPDATE booking_timeline SET completed = true, is_current = false
      WHERE booking_id = $1 AND is_current = true
    `, [booking.id]);

    // Add new timeline step
    await pool.query(`
      INSERT INTO booking_timeline (booking_id, status, title, description, completed, is_current)
      VALUES ($1, $2, $3, $4, $5, true)
    `, [
      booking.id, status, statusTitles[status] || status,
      `Statut mis à jour: ${statusTitles[status]}`,
      status === 'completed' || status === 'cancelled',
    ]);

    // Send notifications
    const notifyUserId = req.user.id === booking.client_id ? booking.provider_id : booking.client_id;
    if (notifyUserId) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, $2, $3, 'booking', $4, '📋')
      `, [
        notifyUserId,
        `Mise à jour de réservation`,
        `La réservation ${booking.reference_number} est maintenant: ${statusTitles[status]}`,
        `/bookings/${booking.id}`,
      ]);
    }

    res.json({ message: 'Statut mis à jour', booking: await enrichBooking(result.rows[0]) });

  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================================
// HELPER
// ============================================================

async function enrichBooking(b) {
  // Get client info
  const clientResult = await pool.query(
    "SELECT id, first_name || ' ' || last_name as name, phone, address_street as address, avatar_url FROM users WHERE id = $1",
    [b.client_id]
  );
  const clientData = clientResult.rows[0] || {};

  // Get provider info
  let providerData = {};
  if (b.provider_id) {
    const provResult = await pool.query(`
      SELECT u.id, u.first_name || ' ' || u.last_name as name, u.phone, u.avatar_url,
             p.title, p.rating, p.reviews_count, p.hourly_rate
      FROM users u JOIN providers p ON u.id = p.id
      WHERE u.id = $1
    `, [b.provider_id]);
    providerData = provResult.rows[0] || {};
  }

  return {
    id: b.id,
    referenceNumber: b.reference_number,
    status: b.status,
    serviceCategory: b.service_category,
    serviceIcon: b.service_icon,
    description: b.description,
    urgency: b.urgency,
    client: {
      id: clientData.id,
      name: clientData.name,
      phone: clientData.phone,
      address: clientData.address || b.address,
    },
    provider: b.provider_id ? {
      id: providerData.id,
      name: providerData.name,
      title: providerData.title || '',
      phone: providerData.phone,
      avatarUrl: providerData.avatar_url || '',
      rating: parseFloat(providerData.rating) || 0,
      reviewsCount: providerData.reviews_count || 0,
      hourlyRate: parseFloat(providerData.hourly_rate) || 0,
    } : undefined,
    scheduledDate: b.scheduled_date,
    scheduledTime: b.scheduled_time,
    createdAt: b.created_at,
    pricing: {
      basePrice: parseFloat(b.base_price),
      urgencyFee: parseFloat(b.urgency_fee),
      platformFee: parseFloat(b.platform_fee),
      discount: parseFloat(b.discount),
      total: parseFloat(b.total),
    },
    address: b.address,
    notes: b.notes,
    durationHours: b.duration_hours ? parseFloat(b.duration_hours) : undefined,
    etaMinutes: b.eta_minutes,
  };
}

module.exports = router;
