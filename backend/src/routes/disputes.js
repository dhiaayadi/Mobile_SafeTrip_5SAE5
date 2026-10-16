const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// ============================================================
// CLIENT ROUTES
// ============================================================

/**
 * POST /api/disputes
 * Create a new dispute/reclamation (client or prestataire)
 */
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      bookingId, bookingRef, serviceTitle,
      accusedId, accusedName, accusedRole,
      reason, description, category,
      amount, disputedAmount,
      photos, evidenceUrls,
    } = req.body;

    if (!reason || !description) {
      return res.status(400).json({ error: 'La raison et la description sont obligatoires' });
    }

    // Get reporter info
    const userResult = await pool.query(
      "SELECT id, first_name || ' ' || last_name as name, role FROM users WHERE id = $1",
      [req.user.id]
    );
    const reporter = userResult.rows[0];

    // Create dispute
    const result = await pool.query(`
      INSERT INTO disputes (
        booking_id, booking_ref, service_title,
        reporter_id, reporter_name, reporter_role,
        accused_id, accused_name, accused_role,
        reason, description, category,
        amount, disputed_amount,
        photos, evidence_urls,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'open')
      RETURNING *
    `, [
      bookingId || null, bookingRef || null, serviceTitle || null,
      reporter.id, reporter.name, reporter.role,
      accusedId || null, accusedName || null, accusedRole || null,
      reason, description, category || null,
      amount || null, disputedAmount || null,
      photos || null, evidenceUrls || null,
    ]);

    const dispute = result.rows[0];

    // Create initial timeline entry
    await pool.query(`
      INSERT INTO dispute_timeline (dispute_id, action, performed_by)
      VALUES ($1, 'Réclamation ouverte', $2)
    `, [dispute.id, reporter.name]);

    // Create notification for admin
    const admins = await pool.query("SELECT id FROM users WHERE role = 'admin'");
    for (const admin of admins.rows) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, 'Nouvelle réclamation', $2, 'system', $3, '⚠️')
      `, [
        admin.id,
        `Nouvelle réclamation de ${reporter.name} - ${reason}`,
        `/admin/disputes`,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'dispute.create', 'dispute', $2, $3)
    `, [req.user.id, dispute.id, JSON.stringify({ reason, bookingRef })]);

    res.status(201).json({
      message: 'Réclamation créée avec succès',
      dispute: formatDispute(dispute),
    });

  } catch (error) {
    console.error('Create dispute error:', error);
    res.status(500).json({ error: 'Erreur lors de la création de la réclamation' });
  }
});

/**
 * GET /api/disputes
 * Get disputes for current user (or all for admin)
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query;
    let countQuery;
    let params = [];

    if (req.user.role === 'admin') {
      // Admin sees all disputes
      query = 'SELECT * FROM disputes';
      countQuery = 'SELECT COUNT(*) FROM disputes';

      if (status && status !== 'all') {
        query += ' WHERE status = $1';
        countQuery += ' WHERE status = $1';
        params.push(status);
      }
    } else {
      // Users see only their own disputes
      query = 'SELECT * FROM disputes WHERE reporter_id = $1';
      countQuery = 'SELECT COUNT(*) FROM disputes WHERE reporter_id = $1';
      params.push(req.user.id);

      if (status && status !== 'all') {
        query += ' AND status = $' + (params.length + 1);
        countQuery += ' AND status = $' + (params.length + 1);
        params.push(status);
      }
    }

    // Get total count
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].count);

    // Get paginated results
    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);

    const disputes = result.rows.map(formatDispute);

    res.json({
      disputes,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error('Get disputes error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des réclamations' });
  }
});

/**
 * GET /api/disputes/:id
 * Get single dispute details
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM disputes WHERE id = $1', [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réclamation non trouvée' });
    }

    const dispute = result.rows[0];

    // Check access (admin or reporter or accused)
    if (req.user.role !== 'admin' &&
        dispute.reporter_id !== req.user.id &&
        dispute.accused_id !== req.user.id) {
      return res.status(403).json({ error: 'Accès non autorisé' });
    }

    // Get timeline
    const timelineResult = await pool.query(
      'SELECT * FROM dispute_timeline WHERE dispute_id = $1 ORDER BY created_at ASC',
      [dispute.id]
    );

    const formattedDispute = formatDispute(dispute);
    formattedDispute.timeline = timelineResult.rows.map(t => ({
      date: t.created_at,
      action: t.action,
      by: t.performed_by,
    }));

    res.json({ dispute: formattedDispute });

  } catch (error) {
    console.error('Get dispute error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================================
// ADMIN ROUTES
// ============================================================

/**
 * PUT /api/disputes/:id/investigate
 * Admin: Start investigation on a dispute
 */
router.put('/:id/investigate', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE disputes SET status = 'in_investigation', updated_at = NOW()
      WHERE id = $1 AND status IN ('open', 'investigating')
      RETURNING *
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réclamation non trouvée ou ne peut pas être investiguée' });
    }

    const dispute = result.rows[0];

    // Add timeline entry
    await pool.query(`
      INSERT INTO dispute_timeline (dispute_id, action, performed_by)
      VALUES ($1, 'Enquête ouverte par l''administrateur', 'Admin')
    `, [dispute.id]);

    // Notify reporter
    await pool.query(`
      INSERT INTO notifications (user_id, title, message, type, link, icon)
      VALUES ($1, 'Réclamation en cours d''enquête', $2, 'system', $3, '🔍')
    `, [
      dispute.reporter_id,
      `Votre réclamation concernant "${dispute.reason}" est en cours d'investigation`,
      `/disputes/${dispute.id}`,
    ]);

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'dispute.investigate', 'dispute', $2, '{"status": "in_investigation"}')
    `, [req.user.id, dispute.id]);

    res.json({
      message: 'Enquête ouverte',
      dispute: formatDispute(result.rows[0]),
    });

  } catch (error) {
    console.error('Investigate dispute error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/disputes/:id/resolve
 * Admin: Resolve a dispute with a decision
 */
router.put('/:id/resolve', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const { decision, amountResolved, notes } = req.body;

    if (!decision) {
      return res.status(400).json({ error: 'Une décision est requise' });
    }

    const validDecisions = ['full_refund', 'partial_refund', 'payout_provider', 'mediation'];
    if (!validDecisions.includes(decision)) {
      return res.status(400).json({ error: 'Décision invalide' });
    }

    const resolution = {
      decision,
      amountResolved: amountResolved || 0,
      notes: notes || '',
      resolvedAt: new Date().toISOString(),
    };

    const result = await pool.query(`
      UPDATE disputes SET
        status = 'resolved',
        resolution = $1,
        resolved_at = NOW(),
        updated_at = NOW()
      WHERE id = $2 AND status IN ('open', 'investigating', 'in_investigation')
      RETURNING *
    `, [JSON.stringify(resolution), req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réclamation non trouvée ou déjà résolue' });
    }

    const dispute = result.rows[0];

    // Decision labels
    const decisionLabels = {
      full_refund: 'Remboursement intégral au client',
      partial_refund: 'Remboursement partiel',
      payout_provider: 'Paiement au prestataire',
      mediation: 'Médiation et avoir plateforme',
    };

    // Add timeline entry
    await pool.query(`
      INSERT INTO dispute_timeline (dispute_id, action, performed_by)
      VALUES ($1, $2, 'Admin')
    `, [dispute.id, `Arbitrage rendu : ${decisionLabels[decision]}`]);

    // Notify reporter
    await pool.query(`
      INSERT INTO notifications (user_id, title, message, type, link, icon)
      VALUES ($1, 'Réclamation résolue', $2, 'system', $3, '✅')
    `, [
      dispute.reporter_id,
      `Votre réclamation a été résolue : ${decisionLabels[decision]}`,
      `/disputes/${dispute.id}`,
    ]);

    // Notify accused if exists
    if (dispute.accused_id) {
      await pool.query(`
        INSERT INTO notifications (user_id, title, message, type, link, icon)
        VALUES ($1, 'Litige résolu', $2, 'system', NULL, '⚖️')
      `, [
        dispute.accused_id,
        `Un litige vous concernant a été résolu : ${decisionLabels[decision]}`,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'dispute.resolve', 'dispute', $2, $3)
    `, [req.user.id, dispute.id, JSON.stringify(resolution)]);

    res.json({
      message: `Réclamation résolue : ${decisionLabels[decision]}`,
      dispute: formatDispute(result.rows[0]),
    });

  } catch (error) {
    console.error('Resolve dispute error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PUT /api/disputes/:id/close
 * Admin: Close a dispute
 */
router.put('/:id/close', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE disputes SET status = 'closed', updated_at = NOW()
      WHERE id = $1
      RETURNING *
    `, [req.params.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Réclamation non trouvée' });
    }

    await pool.query(`
      INSERT INTO dispute_timeline (dispute_id, action, performed_by)
      VALUES ($1, 'Réclamation clôturée', 'Admin')
    `, [req.params.id]);

    res.json({
      message: 'Réclamation clôturée',
      dispute: formatDispute(result.rows[0]),
    });

  } catch (error) {
    console.error('Close dispute error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * GET /api/disputes/:id/timeline
 * Get dispute timeline
 */
router.get('/:id/timeline', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM dispute_timeline WHERE dispute_id = $1 ORDER BY created_at ASC',
      [req.params.id]
    );

    const timeline = result.rows.map(t => ({
      date: t.created_at,
      action: t.action,
      by: t.performed_by,
    }));

    res.json({ timeline });

  } catch (error) {
    console.error('Get timeline error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// ============================================================
// HELPER
// ============================================================

function formatDispute(d) {
  return {
    id: d.id,
    bookingId: d.booking_id,
    bookingRef: d.booking_ref,
    serviceTitle: d.service_title,
    reportedBy: {
      id: d.reporter_id,
      name: d.reporter_name,
      role: d.reporter_role,
    },
    reporterName: d.reporter_name,
    reporterRole: d.reporter_role,
    accusedParty: d.accused_id ? {
      id: d.accused_id,
      name: d.accused_name,
      role: d.accused_role,
    } : undefined,
    reason: d.reason,
    description: d.description,
    category: d.category,
    status: d.status,
    resolution: typeof d.resolution === 'string' ? JSON.parse(d.resolution) : d.resolution,
    amount: d.amount ? parseFloat(d.amount) : undefined,
    disputedAmount: d.disputed_amount ? parseFloat(d.disputed_amount) : undefined,
    photos: d.photos || [],
    evidenceUrls: d.evidence_urls || [],
    createdAt: d.created_at,
    updatedAt: d.updated_at,
    resolvedAt: d.resolved_at,
  };
}

module.exports = router;
