const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');
const { generateToken, authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * POST /api/auth/register
 * Register a new user (client or prestataire)
 */
router.post('/register', async (req, res) => {
  try {
    const {
      firstName, lastName, email, phone, password, role,
      // Provider specific fields
      companyName, siret, hourlyRate, specialties,
      // Client specific fields
      addressStreet, addressCity, addressPostalCode
    } = req.body;

    // Validation
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis' });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 8 caractères' });
    }

    const validRoles = ['client', 'prestataire'];
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Rôle invalide' });
    }

    // Check if email already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rowCount > 0) {
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    const userRole = role || 'client';

    // Create user
    const result = await pool.query(`
      INSERT INTO users (first_name, last_name, email, phone, password_hash, role, is_verified, address_street, address_city, address_postal_code)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id, first_name, last_name, email, phone, role, is_verified, created_at
    `, [firstName, lastName, email, phone, passwordHash, userRole, true,
        addressStreet || null, addressCity || null, addressPostalCode || null]);

    const user = result.rows[0];

    // If provider, create provider profile
    if (userRole === 'prestataire') {
      await pool.query(`
        INSERT INTO providers (id, business_name, specialty, specialties, hourly_rate, status)
        VALUES ($1, $2, $3, $4, $5, 'pending')
      `, [
        user.id,
        companyName || null,
        specialties && specialties.length > 0 ? specialties[0] : null,
        specialties || [],
        parseFloat(hourlyRate) || 45.00,
      ]);
    }

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.register', 'user', $1, $2)
    `, [user.id, JSON.stringify({ method: 'email', role: userRole })]);

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Format response to match frontend expectations
    const responseUser = {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      name: `${user.first_name} ${user.last_name}`,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.is_verified,
      createdAt: user.created_at,
    };

    res.status(201).json({
      message: 'Compte créé avec succès',
      token,
      user: responseUser,
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Erreur lors de l\'inscription' });
  }
});

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis' });
    }

    // Find user by email (and optionally by role)
    let query = 'SELECT * FROM users WHERE email = $1';
    let params = [email];

    if (role) {
      query += ' AND role = $2';
      params.push(role);
    }

    const result = await pool.query(query, params);

    if (result.rowCount === 0) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Email ou mot de passe incorrect' });
    }

    // Generate token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
      VALUES ($1, 'user.login', 'user', $1, $2, $3)
    `, [user.id, JSON.stringify({ method: 'email' }), req.ip]);

    // Format response
    const responseUser = {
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
      address: user.address_street ? {
        street: user.address_street,
        city: user.address_city,
        postalCode: user.address_postal_code,
        country: user.address_country,
      } : undefined,
      notifications: {
        push: user.notif_push,
        email: user.notif_email,
        sms: user.notif_sms,
      },
      createdAt: user.created_at,
    };

    res.json({
      message: 'Connexion réussie',
      token,
      user: responseUser,
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Erreur lors de la connexion' });
  }
});

/**
 * GET /api/auth/me
 * Get current user info from token
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    const user = result.rows[0];

    const responseUser = {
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
      address: user.address_street ? {
        street: user.address_street,
        city: user.address_city,
        postalCode: user.address_postal_code,
        country: user.address_country,
        additionalInfo: user.address_additional_info,
      } : undefined,
      notifications: {
        push: user.notif_push,
        email: user.notif_email,
        sms: user.notif_sms,
      },
      createdAt: user.created_at,
    };

    // If provider, add provider-specific data
    if (user.role === 'prestataire') {
      const provResult = await pool.query('SELECT * FROM providers WHERE id = $1', [user.id]);
      if (provResult.rowCount > 0) {
        const prov = provResult.rows[0];
        Object.assign(responseUser, {
          businessName: prov.business_name,
          title: prov.title,
          bio: prov.bio,
          specialty: prov.specialty,
          specialties: prov.specialties,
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
          workingHours: prov.working_hours,
        });
      }
    }

    res.json({ user: responseUser });

  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/auth/forgot-password
 * Send password reset email (placeholder)
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email requis' });
    }

    const result = await pool.query('SELECT id FROM users WHERE email = $1', [email]);

    // Always return success (security best practice - don't reveal if email exists)
    res.json({
      message: 'Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/**
 * POST /api/auth/change-password
 * Change password for authenticated user
 */
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Mot de passe actuel et nouveau mot de passe requis' });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères' });
    }

    // Get current user
    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Utilisateur non trouvé' });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Mot de passe actuel incorrect' });
    }

    // Hash and update
    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, req.user.id]);

    // Log audit
    await pool.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES ($1, 'user.change_password', 'user', $1, '{"method": "manual"}')
    `, [req.user.id]);

    res.json({ message: 'Mot de passe modifié avec succès' });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Erreur lors du changement de mot de passe' });
  }
});

module.exports = router;
