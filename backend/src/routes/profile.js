const express = require('express');
const { pool } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * GET /api/profile
 * Get current user's profile
 */
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Profil non trouvé' });
    }

    const user = result.rows[0];

    const profile = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar_url,
      avatarUrl: user.avatar_url,
      isVerified: user.is_verified,
      address: {
        street: user.address_street || '',
        city: user.address_city || '',
        postalCode: user.address_postal_code || '',
        country: user.address_country || 'Tunisie',
        additionalInfo: user.address_additional_info || '',
      },
      notifications: {
        push: user.notif_push,
        email: user.notif_email,
        sms: user.notif_sms,
      },
      createdAt: user.created_at,
    };

    // If provider, add provider details
    if (user.role === 'prestataire') {
      const provResult = await pool.query('SELECT * FROM providers WHERE id = $1', [user.id]);
      if (provResult.rowCount > 0) {
        const prov = provResult.rows[0];
        Object.assign(profile, {
          businessName: prov.business_name,
          title: prov.title,
          bio: prov.bio,
          specialty: prov.specialty,
          specialties: prov.specialties || [],
          hourlyRate: parseFloat(prov.hourly_rate),
          rating: parseFloat(prov.rating),
          reviewsCount: prov.reviews_count,
          trustScore: parseFloat(prov.trust_score),
          responseTime: prov.response_time,
          completedJobs: prov.completed_jobs,
          status: prov.status,
          badges: prov.badges || [],
          verified: prov.status === 'verified',
          location: prov.latitude ? {
            latitude: parseFloat(prov.latitude),
            longitude: parseFloat(prov.longitude),
            address: prov.location_address,
            city: prov.location_city,
          } : undefined,
          workingHours: prov.working_hours || {},
        });

        // Get provider documents
        const docsResult = await pool.query(
          'SELECT * FROM provider_documents WHERE provider_id = $1 ORDER BY uploaded_at DESC',
          [user.id]
        );
        profile.providerDocuments = docsResult.rows.map(doc => ({
          id: doc.id,
          type: doc.type,
          name: doc.name,
          title: doc.title,
          url: doc.file_url,
          status: doc.status,
          uploadedAt: doc.uploaded_at,
          reviewedAt: doc.reviewed_at,
          notes: doc.notes,
        }));

        // Get provider reviews
        const reviewsResult = await pool.query(`
          SELECT r.*, u.first_name || ' ' || u.last_name as author_name, u.avatar_url as author_avatar
          FROM reviews r
          LEFT JOIN users u ON r.client_id = u.id
          WHERE r.provider_id = $1
          ORDER BY r.created_at DESC
          LIMIT 20
        `, [user.id]);
        profile.reviews = reviewsResult.rows.map(r => ({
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
      }
    }

    res.json({ profile });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération du profil' });
  }
});

/**
 * PUT /api/profile
 * Update current user's profile
 */
router.put('/', authenticateToken, async (req, res) => {
  try {
    const {
      name, firstName, lastName, phone, email, avatarUrl,
      address, notifications,
      // Provider fields
      businessName, title, bio, specialty, specialties,
      hourlyRate, workingHours, location,
    } = req.body;

    // Parse name into first/last if provided as single field
    let fName = firstName;
    let lName = lastName;
    if (!fName && name) {
      const parts = name.split(' ');
      fName = parts[0];
      lName = parts.slice(1).join(' ') || '';
    }

    // Update user
    const result = await pool.query(`
      UPDATE users SET
        first_name = COALESCE($1, first_name),
        last_name = COALESCE($2, last_name),
        phone = COALESCE($3, phone),
        email = COALESCE($4, email),
        avatar_url = COALESCE($5, avatar_url),
        address_street = COALESCE($6, address_street),
        address_city = COALESCE($7, address_city),
        address_postal_code = COALESCE($8, address_postal_code),
        address_country = COALESCE($9, address_country),
        address_additional_info = COALESCE($10, address_additional_info),
        notif_push = COALESCE($11, notif_push),
        notif_email = COALESCE($12, notif_email),
        notif_sms = COALESCE($13, notif_sms),
        updated_at = NOW()
      WHERE id = $14
      RETURNING *
    `, [
      fName, lName, phone, email, avatarUrl,
      address?.street, address?.city, address?.postalCode,
      address?.country, address?.additionalInfo,
      notifications?.push, notifications?.email, notifications?.sms,
      req.user.id,
    ]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Profil non trouvé' });
    }

    const user = result.rows[0];

    // If provider, update provider-specific fields
    if (user.role === 'prestataire') {
      await pool.query(`
        UPDATE providers SET
          business_name = COALESCE($1, business_name),
          title = COALESCE($2, title),
          bio = COALESCE($3, bio),
          specialty = COALESCE($4, specialty),
          specialties = COALESCE($5, specialties),
          hourly_rate = COALESCE($6, hourly_rate),
          working_hours = COALESCE($7, working_hours),
          latitude = COALESCE($8, latitude),
          longitude = COALESCE($9, longitude),
          location_address = COALESCE($10, location_address),
          location_city = COALESCE($11, location_city),
          updated_at = NOW()
        WHERE id = $12
      `, [
        businessName, title, bio, specialty,
        specialties ? specialties : null,
        hourlyRate ? parseFloat(hourlyRate) : null,
        workingHours ? JSON.stringify(workingHours) : null,
        location?.latitude, location?.longitude,
        location?.address, location?.city,
        req.user.id,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.update_profile', 'user', $1, $2)
    `, [req.user.id, JSON.stringify({ fields: Object.keys(req.body) })]);

    // Return updated profile
    const updatedProfile = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar_url,
      avatarUrl: user.avatar_url,
      isVerified: user.is_verified,
      address: {
        street: user.address_street || '',
        city: user.address_city || '',
        postalCode: user.address_postal_code || '',
        country: user.address_country || 'Tunisie',
      },
      notifications: {
        push: user.notif_push,
        email: user.notif_email,
        sms: user.notif_sms,
      },
      createdAt: user.created_at,
    };

    res.json({
      message: 'Profil mis à jour avec succès',
      profile: updatedProfile,
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du profil' });
  }
});

/**
 * PATCH /api/profile/notifications
 * Update notification preferences
 */
router.patch('/notifications', authenticateToken, async (req, res) => {
  try {
    const { push, email, sms } = req.body;

    await pool.query(`
      UPDATE users SET
        notif_push = COALESCE($1, notif_push),
        notif_email = COALESCE($2, notif_email),
        notif_sms = COALESCE($3, notif_sms),
        updated_at = NOW()
      WHERE id = $4
    `, [push, email, sms, req.user.id]);

    res.json({
      message: 'Préférences de notification mises à jour',
      notifications: { push, email, sms },
    });

  } catch (error) {
    console.error('Update notifications error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * PATCH /api/profile/avatar
 * Update avatar URL
 */
router.patch('/avatar', authenticateToken, async (req, res) => {
  try {
    const { avatarUrl } = req.body;

    await pool.query(
      'UPDATE users SET avatar_url = $1, updated_at = NOW() WHERE id = $2',
      [avatarUrl, req.user.id]
    );

    res.json({ message: 'Avatar mis à jour', avatarUrl });

  } catch (error) {
    console.error('Update avatar error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * DELETE /api/profile
 * Delete user account
 */
router.delete('/', authenticateToken, async (req, res) => {
  try {
    const { confirmation } = req.body;

    if (!confirmation || confirmation.toUpperCase() !== 'SUPPRIMER') {
      return res.status(400).json({ error: 'Veuillez confirmer la suppression en tapant "SUPPRIMER"' });
    }

    // Log audit before deletion
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.delete_account', 'user', $1, '{"confirmed": true}')
    `, [req.user.id]);

    // Delete user (cascades to providers, documents, etc.)
    await pool.query('DELETE FROM users WHERE id = $1', [req.user.id]);

    res.json({ message: 'Compte supprimé avec succès' });

  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du compte' });
  }
});

module.exports = router;
