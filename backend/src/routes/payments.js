const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/payments
 * Get payments for current user
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    let query;
    let params = [];

    if (req.user.role === 'admin') {
      query = `
        SELECT p.*, b.reference_number, b.service_category
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        ORDER BY p.created_at DESC
      `;
    } else if (req.user.role === 'prestataire') {
      query = `
        SELECT p.*, b.reference_number, b.service_category
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        WHERE b.provider_id = $1
        ORDER BY p.created_at DESC
      `;
      params = [req.user.id];
    } else {
      query = `
        SELECT p.*, b.reference_number, b.service_category
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        WHERE b.client_id = $1
        ORDER BY p.created_at DESC
      `;
      params = [req.user.id];
    }

    const result = await pool.query(query, params);

    const payments = result.rows.map(p => ({
      id: p.id,
      bookingId: p.booking_id,
      referenceNumber: p.reference_number,
      serviceCategory: p.service_category,
      amount: parseFloat(p.amount),
      commission: parseFloat(p.commission),
      providerAmount: parseFloat(p.provider_amount),
      status: p.status,
      method: p.method,
      createdAt: p.created_at,
    }));

    res.json({ payments });

  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/payments/:bookingId
 * Get payment for a specific booking
 */
router.get('/:bookingId', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM payments WHERE booking_id = $1',
      [req.params.bookingId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Paiement non trouvé' });
    }

    const p = result.rows[0];
    res.json({
      payment: {
        id: p.id,
        bookingId: p.booking_id,
        amount: parseFloat(p.amount),
        commission: parseFloat(p.commission),
        providerAmount: parseFloat(p.provider_amount),
        status: p.status,
        method: p.method,
        createdAt: p.created_at,
      },
    });

  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/payments
 * Create a payment for a booking (escrow - hold funds)
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { bookingId, amount, method } = req.body;

    if (!bookingId || !amount) {
      return res.status(400).json({ error: 'bookingId et amount sont requis' });
    }

    // Verify booking
    const bookingResult = await pool.query(
      'SELECT * FROM bookings WHERE id = $1 AND client_id = $2',
      [bookingId, req.user.id]
    );

    if (bookingResult.rowCount === 0) {
      return res.status(404).json({ error: 'Réservation non trouvée' });
    }

    // Check no existing payment
    const existingPayment = await pool.query(
      'SELECT id FROM payments WHERE booking_id = $1',
      [bookingId]
    );

    if (existingPayment.rowCount > 0) {
      return res.status(409).json({ error: 'Un paiement existe déjà pour cette réservation' });
    }

    const commission = Math.round(parseFloat(amount) * 0.1 * 100) / 100; // 10% platform fee
    const providerAmount = Math.round((parseFloat(amount) - commission) * 100) / 100;

    const result = await pool.query(`
      INSERT INTO payments (booking_id, amount, commission, provider_amount, status, method)
      VALUES ($1, $2, $3, $4, 'held', $5)
      RETURNING *
    `, [bookingId, parseFloat(amount), commission, providerAmount, method || 'card']);

    const payment = result.rows[0];

    // Notify
    const booking = bookingResult.rows[0];
    if (booking.provider_id) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, 'Paiement reçu', $2, 'payment', $3, '💳')
      `, [
        booking.provider_id,
        `Un paiement de ${providerAmount} DT a été bloqué et sera libéré après validation`,
        `/provider/earnings`,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'payment.create', 'payment', $2, $3)
    `, [req.user.id, payment.id, JSON.stringify({ amount, method, status: 'held' })]);

    res.status(201).json({
      message: 'Paiement effectué (fonds bloqués)',
      payment: {
        id: payment.id,
        bookingId: payment.booking_id,
        amount: parseFloat(payment.amount),
        commission: parseFloat(payment.commission),
        providerAmount: parseFloat(payment.provider_amount),
        status: payment.status,
        method: payment.method,
        createdAt: payment.created_at,
      },
    });

  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Erreur lors du paiement' });
  }
});

/**
 * PUT /api/payments/:id/release
 * Release payment to provider (after client validates)
 */
router.put('/:id/release', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE payments SET status = 'released', updated_at = NOW()
      WHERE id = $1 AND status = 'held'
      RETURNING *
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Paiement non trouvé ou déjà traité' });
    }

    const payment = result.rows[0];

    // Get booking for provider notification
    const bookingResult = await pool.query('SELECT * FROM bookings WHERE id = $1', [payment.booking_id]);
    if (bookingResult.rowCount > 0) {
      const booking = bookingResult.rows[0];
      if (booking.provider_id) {
        await pool.query(`
          INSERT INTO notifications (user_id, title, message, type, icon)
          VALUES ($1, 'Paiement libéré', $2, 'payment', '💰')
        `, [
          booking.provider_id,
          `Le paiement de ${parseFloat(payment.provider_amount)} DT a été libéré sur votre compte`,
        ]);
      }
    }

    res.json({ message: 'Paiement libéré au prestataire', payment: result.rows[0] });

  } catch (error) {
    console.error('Release payment error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/payments/:id/refund
 * Refund payment to client
 */
router.put('/:id/refund', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE payments SET status = 'refunded', updated_at = NOW()
      WHERE id = $1 AND status IN ('held', 'pending')
      RETURNING *
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Paiement non trouvé ou non remboursable' });
    }

    const payment = result.rows[0];

    // Notify client
    const bookingResult = await pool.query('SELECT client_id FROM bookings WHERE id = $1', [payment.booking_id]);
    if (bookingResult.rowCount > 0) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, icon)
        VALUES ($1, 'Remboursement effectué', $2, 'payment', '💳')
      `, [
        bookingResult.rows[0].client_id,
        `Un remboursement de ${parseFloat(payment.amount)} DT a été effectué`,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'payment.refund', 'payment', $2, $3)
    `, [req.user.id, payment.id, JSON.stringify({ amount: payment.amount })]);

    res.json({ message: 'Remboursement effectué' });

  } catch (error) {
    console.error('Refund payment error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
