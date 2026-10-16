const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/admin/stats
 * Get admin dashboard statistics
 */
router.get('/stats', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    // Total revenue
    const revenueResult = await pool.query(
      "SELECT COALESCE(SUM(total), 0) as total_revenue FROM bookings WHERE status = 'completed'"
    );

    // Total bookings
    const bookingsResult = await pool.query('SELECT COUNT(*) FROM bookings');

    // Active providers
    const providersResult = await pool.query(
      "SELECT COUNT(*) FROM providers WHERE status = 'verified'"
    );

    // Active clients
    const clientsResult = await pool.query(
      "SELECT COUNT(*) FROM users WHERE role = 'client'"
    );

    // Cancel rate
    const cancelledResult = await pool.query(
      "SELECT COUNT(*) FROM bookings WHERE status = 'cancelled'"
    );
    const totalBookings = parseInt(bookingsResult.rows[0].count) || 1;
    const cancelRate = (parseInt(cancelledResult.rows[0].count) / totalBookings) * 100;

    // Average rating
    const avgRatingResult = await pool.query(
      'SELECT COALESCE(AVG(rating), 0) as avg_rating FROM reviews'
    );

    // Top categories
    const categoriesResult = await pool.query(`
      SELECT service_category as category, COUNT(*) as count
      FROM bookings
      WHERE service_category IS NOT NULL
      GROUP BY service_category
      ORDER BY count DESC
      LIMIT 10
    `);

    // Revenue by month (last 6 months)
    const revenueByMonthResult = await pool.query(`
      SELECT
        TO_CHAR(created_at, 'YYYY-MM') as month,
        COALESCE(SUM(total), 0) as revenue
      FROM bookings
      WHERE status = 'completed'
        AND created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month ASC
    `);

    const stats = {
      totalRevenue: parseFloat(revenueResult.rows[0].total_revenue),
      totalBookings: parseInt(bookingsResult.rows[0].count),
      activeProviders: parseInt(providersResult.rows[0].count),
      activeClients: parseInt(clientsResult.rows[0].count),
      cancelRate: Math.round(cancelRate * 10) / 10,
      avgRating: Math.round(parseFloat(avgRatingResult.rows[0].avg_rating) * 10) / 10,
      topCategories: categoriesResult.rows.map(r => ({
        category: r.category,
        count: parseInt(r.count),
      })),
      revenueByMonth: revenueByMonthResult.rows.map(r => ({
        month: r.month,
        revenue: parseFloat(r.revenue),
      })),
    };

    res.json({ stats });

  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/admin/users
 * Get all users (admin only)
 */
router.get('/users', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { role, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT id, first_name, last_name, email, phone, role, is_verified, avatar_url, created_at FROM users';
    let params = [];

    if (role && role !== 'all') {
      query += ' WHERE role = $1';
      params.push(role);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    const users = result.rows.map(u => ({
      id: u.id,
      firstName: u.first_name,
      lastName: u.last_name,
      name: `${u.first_name} ${u.last_name}`,
      email: u.email,
      phone: u.phone,
      role: u.role,
      isVerified: u.is_verified,
      avatarUrl: u.avatar_url,
      createdAt: u.created_at,
    }));

    res.json({ users });

  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/admin/audit-logs
 * Get audit logs (admin only)
 */
router.get('/audit-logs', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { action, userId, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT a.*, u.first_name || ' ' || u.last_name as user_name
      FROM audit_logs a
      LEFT JOIN users u ON a.user_id = u.id
    `;
    let params = [];
    const conditions = [];

    if (action) {
      params.push(action);
      conditions.push(`a.action = $${params.length}`);
    }

    if (userId) {
      params.push(userId);
      conditions.push(`a.user_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ` ORDER BY a.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    const logs = result.rows.map(l => ({
      id: l.id,
      userId: l.user_id,
      userName: l.user_name,
      action: l.action,
      entityType: l.entity_type,
      entityId: l.entity_id,
      details: l.details,
      ipAddress: l.ip_address,
      createdAt: l.created_at,
    }));

    res.json({ logs });

  } catch (error) {
    console.error('Audit logs error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

module.exports = router;
