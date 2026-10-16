const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/chat/:bookingId/messages
 * Get chat messages for a booking
 */
router.get('/:bookingId/messages', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(`
      SELECT * FROM chat_messages
      WHERE booking_id = $1
      ORDER BY created_at ASC
      LIMIT $2 OFFSET $3
    `, [req.params.bookingId, parseInt(limit), parseInt(offset)]);

    const messages = result.rows.map(m => ({
      id: m.id,
      bookingId: m.booking_id,
      senderId: m.sender_id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      content: m.content,
      type: m.type,
      imageUrl: m.image_url,
      timestamp: m.created_at,
      isRead: m.is_read,
    }));

    res.json({ messages });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/chat/:bookingId/messages
 * Send a new chat message
 */
router.post('/:bookingId/messages', authenticateToken, async (req, res) => {
  try {
    const { content, type, imageUrl } = req.body;

    if (!content && type !== 'image') {
      return res.status(400).json({ error: 'Le contenu du message est requis' });
    }

    // Get sender name
    const userResult = await pool.query(
      "SELECT first_name || ' ' || last_name as name, role FROM users WHERE id = $1",
      [req.user.id]
    );
    const sender = userResult.rows[0];

    const result = await pool.query(`
      INSERT INTO chat_messages (booking_id, sender_id, sender_name, sender_role, content, type, image_url)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      req.params.bookingId, req.user.id,
      sender.name, sender.role,
      content || '', type || 'text', imageUrl || null,
    ]);

    const msg = result.rows[0];

    // Notify the other party
    const bookingResult = await pool.query(
      'SELECT client_id, provider_id FROM bookings WHERE id = $1',
      [req.params.bookingId]
    );
    if (bookingResult.rowCount > 0) {
      const booking = bookingResult.rows[0];
      const recipientId = req.user.id === booking.client_id ? booking.provider_id : booking.client_id;

      if (recipientId) {
        await pool.query(`
          INSERT INTO notifications (user_id, title, message, type, link, icon)
          VALUES ($1, 'Nouveau message', $2, 'chat', $3, '💬')
        `, [
          recipientId,
          `${sender.name}: ${(content || '📷 Photo').substring(0, 80)}`,
          `/chat/${req.params.bookingId}`,
        ]);
      }
    }

    res.status(201).json({
      message: {
        id: msg.id,
        bookingId: msg.booking_id,
        senderId: msg.sender_id,
        senderName: msg.sender_name,
        senderRole: msg.sender_role,
        content: msg.content,
        type: msg.type,
        imageUrl: msg.image_url,
        timestamp: msg.created_at,
        isRead: msg.is_read,
      },
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/chat/:bookingId/read
 * Mark all messages in a booking chat as read
 */
router.put('/:bookingId/read', authenticateToken, async (req, res) => {
  try {
    await pool.query(`
      UPDATE chat_messages SET is_read = true
      WHERE booking_id = $1 AND sender_id != $2 AND is_read = false
    `, [req.params.bookingId, req.user.id]);

    res.json({ message: 'Messages marqués comme lus' });

  } catch (error) {
    console.error('Mark read error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
