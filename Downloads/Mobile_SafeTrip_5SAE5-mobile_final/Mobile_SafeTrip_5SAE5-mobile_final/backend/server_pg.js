/* ============================================
   SafeTrip - Express Server + API Routes (PostgreSQL)
   ============================================ */
const express = require('express');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const cors = require('cors');
const nodemailer = require('nodemailer');
const db = require('./database_pg');

// Load .env if present
try { require('dotenv').config(); } catch(_) {}

// ============================================
// CONFIG
// ============================================
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'safetrip-secret-key-change-in-production-2024';
const JWT_EXPIRES_IN = '7d';

const app = express();

// Email transporter (Ethereal - free test SMTP)
let emailTransporter = null;

async function setupEmail() {
    try {
        const testAccount = await nodemailer.createTestAccount();
        emailTransporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: { user: testAccount.user, pass: testAccount.pass },
        });
        console.log('✅ Email SMTP ready (Ethereal test)');
        console.log(`   📧 Test email account: ${testAccount.user}`);
        console.log('   🔗 Preview emails at: https://ethereal.email/messages');
    } catch (err) {
        console.warn('⚠️  Email setup failed (no internet?) — emails will be logged only:', err.message);
        emailTransporter = null;
    }
}

async function sendEmail({ to, toName, subject, html }) {
    if (emailTransporter) {
        try {
            const info = await emailTransporter.sendMail({
                from: '"SafeTrip 🛡️" <no-reply@safetrip.com>',
                to: `"${toName}" <${to}>`,
                subject,
                html,
            });
            const preview = nodemailer.getTestMessageUrl(info);
            console.log(`📧 Email sent to ${to}`);
            if (preview) console.log(`   🔗 Preview: ${preview}`);
            return { sent: true, preview };
        } catch (err) {
            console.error('Email send error:', err.message);
        }
    } else {
        console.log(`📧 [EMAIL SIMULATED] To: ${to} | Subject: ${subject}`);
    }
    return { sent: false };
}

// ============================================
// MIDDLEWARE
// ============================================
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Rate limiting for auth routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, message: 'Trop de tentatives. Réessayez dans 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// ============================================
// HELPER FUNCTIONS
// ============================================

function generateToken(user) {
    return jwt.sign(
        { id: user.id, email: user.email, fullName: user.full_name || user.fullName },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
    );
}

function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return null;
    }
}

// Auth middleware (async)
async function requireAuth(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');

    if (!token) {
        return res.status(401).json({ success: false, message: 'Non authentifié' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        return res.status(401).json({ success: false, message: 'Token invalide ou expiré' });
    }

    // Check session in DB
    const session = await db.findSession(token);
    if (!session) {
        return res.status(401).json({ success: false, message: 'Session expirée' });
    }

    req.user = decoded;
    next();
}

// ============================================
// AUTH ROUTES
// ============================================

app.post('/api/auth/register', authLimiter, async (req, res) => {
    try {
        const { email, password, fullName } = req.body;

        if (!email || !password || !fullName) {
            return res.status(400).json({ success: false, message: 'Email, mot de passe et nom requis' });
        }

        if (password.length < 8) {
            return res.status(400).json({ success: false, message: 'Le mot de passe doit faire au moins 8 caractères' });
        }

        const user = await db.createUser({ email, password, fullName });
        const token = generateToken(user);

        await db.createSession(user.id, token, req.ip, req.headers['user-agent']);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
            success: true,
            message: 'Compte créé avec succès',
            token,
            user: { id: user.id, email: user.email, fullName: user.fullName }
        });
    } catch (err) {
        if (err.message === 'EMAIL_EXISTS') {
            return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé' });
        }
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/auth/login', authLimiter, async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
        }

        const recentFailed = await db.getRecentFailedAttempts(email);
        if (recentFailed >= 5) {
            return res.status(429).json({ success: false, message: 'Compte temporairement bloqué. Réessayez dans 15 minutes.' });
        }

        const user = await db.findUserByEmail(email);

        if (!user || !db.verifyPassword(password, user.password)) {
            await db.recordLoginAttempt(email, req.ip, false);
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }

        await db.recordLoginAttempt(email, req.ip, true);

        const token = generateToken(user);
        await db.createSession(user.id, token, req.ip, req.headers['user-agent']);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
            success: true,
            message: 'Connexion réussie',
            token,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                avatarUrl: user.avatar_url
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/auth/logout', async (req, res) => {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    if (token) {
        await db.deleteSession(token);
    }
    res.clearCookie('token');
    res.json({ success: true, message: 'Déconnexion réussie' });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
        const user = await db.findUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
        }
        res.json({ success: true, user });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
    try {
        const { email } = req.body;
        const user = await db.findUserByEmail(email);

        if (!user) {
            return res.json({ success: true, message: 'Si cet email existe, un code a été envoyé.' });
        }

        const resetCode = await db.createPasswordReset(user.id);
        console.log(`🔑 Password reset code for ${email}: ${resetCode}`);

        res.json({ success: true, message: 'Code de réinitialisation envoyé.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const { email, code, newPassword } = req.body;

        if (!email || !code || !newPassword) {
            return res.status(400).json({ success: false, message: 'Email, code et nouveau mot de passe requis' });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: 'Le mot de passe doit faire au moins 8 caractères' });
        }

        const user = await db.verifyResetCode(email, code);
        if (!user) {
            return res.status(400).json({ success: false, message: 'Code invalide ou expiré' });
        }

        await db.updatePassword(user.id, newPassword);
        await db.deleteAllUserSessions(user.id);

        res.json({ success: true, message: 'Mot de passe réinitialisé avec succès' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// EMERGENCY CONTACTS
// ============================================

app.get('/api/emergency-contacts', requireAuth, async (req, res) => {
    try {
        const contacts = await db.getEmergencyContacts(req.user.id);
        res.json({ success: true, data: contacts });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/emergency-contacts', requireAuth, async (req, res) => {
    try {
        const { name, phone, email, relationship, isPrimary } = req.body;

        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Nom et téléphone requis' });
        }

        const contact = await db.createEmergencyContact({
            userId: req.user.id,
            name,
            phone,
            email: email || null,
            relationship: relationship || null,
            isPrimary: isPrimary || false
        });

        res.json({ success: true, data: contact });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/emergency-contacts/:id', requireAuth, async (req, res) => {
    try {
        const contact = await db.updateEmergencyContact(req.params.id, req.body);
        res.json({ success: true, data: contact });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.delete('/api/emergency-contacts/:id', requireAuth, async (req, res) => {
    try {
        await db.deleteEmergencyContact(req.params.id);
        res.json({ success: true, message: 'Contact supprimé' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// SOS ALERTS
// ============================================

app.post('/api/sos/alert', requireAuth, async (req, res) => {
    try {
        const { latitude, longitude, alertType, message } = req.body;

        const alert = await db.createSOSAlert({
            userId: req.user.id,
            latitude: latitude || null,
            longitude: longitude || null,
            alertType: alertType || 'general',
            message: message || null
        });

        if (latitude && longitude) {
            await db.saveLocation(req.user.id, latitude, longitude);
        }

        const contacts = await db.getEmergencyContacts(req.user.id);
        const user = await db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

        let mapsLink = '';
        let coordText = 'Position inconnue';
        if (latitude && longitude) {
            mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
            coordText = `${parseFloat(latitude).toFixed(6)}, ${parseFloat(longitude).toFixed(6)}`;
        }

        const notifiedContacts = [];
        for (const contact of contacts) {
            const contactEmail = contact.email || `${(contact.name || 'contact').toLowerCase().replace(/[^a-z0-9]/g, '')}@safetrip.com`;
            if (contactEmail) {
                const emailHtml = `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8"></head>
                <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="background: #EF4444; padding: 30px; text-align: center;">
                      <h1 style="color: white; margin: 0; font-size: 32px;">🚨 ALERTE SOS</h1>
                      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 18px;">${userName} a besoin d'aide !</p>
                    </div>
                    <div style="padding: 30px;">
                      <p style="font-size: 16px; color: #333;">Bonjour <strong>${contact.name}</strong>,</p>
                      <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> a déclenché une alerte SOS via SafeTrip.</p>
                      <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #DC2626; margin: 0 0 10px;">📍 Position GPS</h3>
                        <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                        ${mapsLink ? `<p style="margin: 10px 0 0;"><a href="${mapsLink}" style="background: #EF4444; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">📍 Voir sur Google Maps</a></p>` : ''}
                        <p style="margin: 15px 0 0; color: #555;">Heure de l'alerte : <strong>${new Date().toLocaleString('fr-FR')}</strong></p>
                        ${message ? `<p style="margin: 10px 0 0; color: #555;">Message : <strong>${message}</strong></p>` : ''}
                      </div>
                      <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #16A34A; margin: 0 0 10px;">📡 Suivi en temps réel</h3>
                        <p style="margin: 0; color: #555;">Suivez la position en direct de ${userName} :</p>
                        <p style="margin: 10px 0 0;"><a href="http://localhost:3000/track/${alert.id}" style="background: #22C55E; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">📡 Suivre en temps réel</a></p>
                      </div>
                      <div style="border-top: 1px solid #eee; margin-top: 20px; padding-top: 20px; color: #888; font-size: 14px;">
                        <p>⚠️ Si ${userName} est en danger immédiat, appelez le <strong>15 (SAMU)</strong> ou le <strong>17 (Police)</strong> ou le <strong>112</strong></p>
                        <p style="margin-top: 10px;">— L'équipe SafeTrip 🛡️</p>
                      </div>
                    </div>
                  </div>
                </body>
                </html>`;

                const result = await sendEmail({
                    to: contactEmail,
                    toName: contact.name,
                    subject: `🚨 ALERTE SOS - ${userName} a besoin d'aide !`,
                    html: emailHtml
                });
                notifiedContacts.push({ ...contact, email: contactEmail, emailSent: result.sent, preview: result.preview });
            } else {
                notifiedContacts.push({ ...contact, emailSent: false });
            }
        }

        res.json({
            success: true,
            data: alert,
            notifiedContacts,
            message: `Alerte SOS envoyée. ${notifiedContacts.filter(c => c.emailSent).length} contact(s) notifié(s) par email.`
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/sos/alerts', requireAuth, async (req, res) => {
    try {
        const alerts = await db.getSOSAlerts(req.user.id);
        res.json({ success: true, data: alerts });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/sos/alerts/:id/resolve', requireAuth, async (req, res) => {
    try {
        const alert = await db.updateSOSAlertStatus(req.params.id, 'resolved');
        res.json({ success: true, data: alert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/sos/active', requireAuth, async (req, res) => {
    try {
        const alert = await db.getActiveSOSAlert(req.user.id);
        res.json({ success: true, data: alert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// INCIDENTS
// ============================================

app.post('/api/incidents', requireAuth, async (req, res) => {
    try {
        const { type, description, latitude, longitude, photoUrl } = req.body;

        if (!type) {
            return res.status(400).json({ success: false, message: "Type d'incident requis" });
        }

        const incident = await db.createIncident({
            userId: req.user.id,
            type,
            description,
            latitude,
            longitude,
            photoUrl
        });

        res.json({ success: true, data: incident });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/incidents', requireAuth, async (req, res) => {
    try {
        const incidents = await db.getIncidents(req.user.id);
        res.json({ success: true, data: incidents });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/incidents/nearby', async (req, res) => {
    try {
        const { lat, lng, radius } = req.query;
        if (!lat || !lng) {
            return res.status(400).json({ success: false, message: 'lat et lng requis' });
        }
        const incidents = await db.getNearbyIncidents(parseFloat(lat), parseFloat(lng), parseFloat(radius) || 10);
        res.json({ success: true, data: incidents });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// SAFE ZONES
// ============================================

app.get('/api/safe-zones', requireAuth, async (req, res) => {
    try {
        const zones = await db.getSafeZones(req.user.id);
        res.json({ success: true, data: zones });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/safe-zones', requireAuth, async (req, res) => {
    try {
        const { name, latitude, longitude, radius } = req.body;

        if (!name || !latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'Nom, latitude et longitude requis' });
        }

        const zone = await db.createSafeZone({
            userId: req.user.id,
            name,
            latitude,
            longitude,
            radius: radius || 500
        });

        res.json({ success: true, data: zone });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/safe-zones/:id', requireAuth, async (req, res) => {
    try {
        const zone = await db.updateSafeZone(req.params.id, req.body);
        res.json({ success: true, data: zone });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.delete('/api/safe-zones/:id', requireAuth, async (req, res) => {
    try {
        await db.deleteSafeZone(req.params.id);
        res.json({ success: true, message: 'Zone sûre supprimée' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// LOCATION TRACKING
// ============================================

app.post('/api/location/update', requireAuth, async (req, res) => {
    try {
        const { latitude, longitude } = req.body;
        if (!latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'latitude et longitude requis' });
        }
        await db.saveLocation(req.user.id, latitude, longitude);
        res.json({ success: true, message: 'Position mise à jour' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/location/history', requireAuth, async (req, res) => {
    try {
        const history = await db.getLocationHistory(req.user.id, parseInt(req.query.limit) || 50);
        res.json({ success: true, data: history });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/location/latest', requireAuth, async (req, res) => {
    try {
        const location = await db.getLatestLocation(req.user.id);
        res.json({ success: true, data: location });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/location/share', requireAuth, async (req, res) => {
    try {
        const { contactId, latitude, longitude, expiresIn } = req.body;

        if (!contactId) {
            return res.status(400).json({ success: false, message: 'contactId requis' });
        }

        const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 60 * 1000).toISOString() : null;

        const sharing = await db.createLocationSharing({
            userId: req.user.id,
            sharedWithContactId: contactId,
            expiresAt
        });

        const trackingUrl = `http://localhost:${PORT}/track/${sharing.share_token || sharing.id}`;

        const contact = await db.getEmergencyContactById(contactId);
        const user = await db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

        let emailSent = false;
        let emailPreview = null;
        const contactEmail = contact ? contact.email : null;
        const coordText = latitude && longitude ? `${parseFloat(latitude).toFixed(6)}, ${parseFloat(longitude).toFixed(6)}` : 'Non disponible';
        const mapsLink = latitude && longitude ? `https://maps.google.com/?q=${latitude},${longitude}` : '';

        if (contactEmail) {
            const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: #22C55E; padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 28px;">📡 Partage de position</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">${userName} partage sa position avec vous</p>
                </div>
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Bonjour <strong>${contact.name}</strong>,</p>
                  <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> partage sa position en temps réel via SafeTrip.</p>
                  <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #16A34A; margin: 0 0 10px;">📍 Position actuelle</h3>
                    <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                    ${mapsLink ? `<p style="margin: 10px 0;"><a href="${mapsLink}" style="background: #3B82F6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">🗺️ Voir sur Google Maps</a></p>` : ''}
                    <p style="margin: 10px 0 0;"><a href="${trackingUrl}" style="background: #22C55E; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px;">📡 Suivre en temps réel</a></p>
                    <p style="margin: 10px 0 0; color: #888; font-size: 13px;">La carte se met à jour automatiquement toutes les 10 secondes</p>
                  </div>
                  <div style="border-top: 1px solid #eee; margin-top: 20px; padding-top: 20px; color: #888; font-size: 14px;">
                    <p>— L'équipe SafeTrip 🛡️</p>
                  </div>
                </div>
              </div>
            </body>
            </html>`;

            const result = await sendEmail({
                to: contactEmail,
                toName: contact.name,
                subject: `📡 ${userName} partage sa position avec vous`,
                html: emailHtml,
            });
            emailSent = result.sent;
            emailPreview = result.preview;
        }

        res.json({
            success: true,
            data: sharing,
            trackingUrl,
            emailSent,
            emailPreview,
            message: `Position partagée. Email envoyé à ${contact ? contact.name : 'votre proche'} (${contactEmail}).`
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/location/share/:id/stop', requireAuth, async (req, res) => {
    try {
        const sharing = await db.stopLocationSharing(req.params.id);
        res.json({ success: true, data: sharing });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/location/sharing', requireAuth, async (req, res) => {
    try {
        const sharing = await db.getActiveLocationSharing(req.user.id);
        res.json({ success: true, data: sharing });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// EMERGENCY SERVICES (static data)
// ============================================

app.get('/api/emergency-services', (req, res) => {
    try {
        const { country } = req.query;
        const services = {
            'TN': { police: '197', ambulance: '190', fire: '198', general: '1919' },
            'FR': { police: '17', ambulance: '15', fire: '18', general: '112' },
            'US': { general: '911' },
            'UK': { general: '999' }
        };
        const data = country && services[country.toUpperCase()] ? services[country.toUpperCase()] : services['TN'];
        res.json({ success: true, data });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// AUTH CHECK
// ============================================

app.get('/api/auth/check', async (req, res) => {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.json({ authenticated: false });

    const decoded = verifyToken(token);
    const session = decoded ? await db.findSession(token) : null;

    if (!decoded || !session) {
        return res.json({ authenticated: false });
    }

    res.json({ authenticated: true, user: decoded });
});

// ============================================
// MODULE 4 - ACTIVITIES
// ============================================

app.get('/api/module4/activities', async (req, res) => {
    try {
        const { category, search } = req.query;
        let activities;
        if (search) {
            activities = await db.searchActivities(search);
        } else if (category) {
            activities = await db.getActivitiesByCategory(category);
        } else {
            activities = await db.getAllActivities();
        }
        res.json({ success: true, activities });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/activities/:id', async (req, res) => {
    try {
        const activity = await db.getActivityById(req.params.id);
        if (!activity) return res.status(404).json({ success: false, message: 'Activité non trouvée' });
        res.json({ success: true, activity });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - PREFERENCES
// ============================================

app.get('/api/module4/preferences', requireAuth, async (req, res) => {
    try {
        const preferences = await db.getUserPreferences(req.user.id);
        res.json({ success: true, preferences });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/preferences', requireAuth, async (req, res) => {
    try {
        const preferences = await db.saveUserPreferences(req.user.id, req.body);
        res.json({ success: true, preferences });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - FAVORITES
// ============================================

app.get('/api/module4/favorites', requireAuth, async (req, res) => {
    try {
        const favorites = await db.getUserFavorites(req.user.id);
        res.json({ success: true, favorites });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/favorites', requireAuth, async (req, res) => {
    try {
        const { activityId, notes } = req.body;
        const fav = await db.addFavorite(req.user.id, activityId, notes);
        res.json({ success: true, favorite: fav });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/favorites/:activityId', requireAuth, async (req, res) => {
    try {
        await db.removeFavorite(req.user.id, req.params.activityId);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/favorites/:activityId/check', requireAuth, async (req, res) => {
    try {
        const isFav = await db.isFavorite(req.user.id, req.params.activityId);
        res.json({ success: true, isFavorite: isFav });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - JOURNALS
// ============================================

app.get('/api/module4/journals', requireAuth, async (req, res) => {
    try {
        const journals = await db.getUserJournals(req.user.id);
        res.json({ success: true, journals });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/journals/:id', requireAuth, async (req, res) => {
    try {
        const journal = await db.getJournalById(req.params.id);
        if (!journal) return res.status(404).json({ success: false, message: 'Journal non trouvé' });
        const memories = await db.getMemoriesByJournal(req.params.id);
        res.json({ success: true, journal, memories });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/journals', requireAuth, async (req, res) => {
    try {
        const journal = await db.createJournal(req.user.id, req.body);
        res.json({ success: true, journal });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/journals/:id', requireAuth, async (req, res) => {
    try {
        const journal = await db.updateJournal(req.params.id, req.body);
        res.json({ success: true, journal });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/journals/:id', requireAuth, async (req, res) => {
    try {
        await db.deleteJournal(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - MEMORIES
// ============================================

app.get('/api/module4/journals/:journalId/memories', requireAuth, async (req, res) => {
    try {
        const memories = await db.getMemoriesByJournal(req.params.journalId);
        res.json({ success: true, memories });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/journals/:journalId/memories', requireAuth, async (req, res) => {
    try {
        const memory = await db.createMemory(req.user.id, req.params.journalId, req.body);
        res.json({ success: true, memory });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/memories/:id', requireAuth, async (req, res) => {
    try {
        const memory = await db.updateMemory(req.params.id, req.body);
        res.json({ success: true, memory });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/memories/:id', requireAuth, async (req, res) => {
    try {
        await db.deleteMemory(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - EVALUATIONS
// ============================================

app.get('/api/module4/evaluations', requireAuth, async (req, res) => {
    try {
        const evaluations = await db.getUserEvaluations(req.user.id);
        res.json({ success: true, evaluations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/evaluations/activity/:activityId', async (req, res) => {
    try {
        const evaluations = await db.getActivityEvaluations(req.params.activityId);
        res.json({ success: true, evaluations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/evaluations', requireAuth, async (req, res) => {
    try {
        const { activityId, ...data } = req.body;
        const evaluation = await db.createEvaluation(req.user.id, activityId, data);
        res.json({ success: true, evaluation });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/evaluations/:id', requireAuth, async (req, res) => {
    try {
        await db.deleteEvaluation(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - RECOMMENDATIONS & SUGGESTIONS
// ============================================

app.get('/api/module4/recommendations', requireAuth, async (req, res) => {
    try {
        const recommendations = await db.getUserRecommendations(req.user.id);
        res.json({ success: true, recommendations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/recommendations/refresh', requireAuth, async (req, res) => {
    try {
        const recommendations = await db.refreshUserRecommendations(req.user.id);
        res.json({ success: true, recommendations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/suggestions', requireAuth, async (req, res) => {
    try {
        const suggestions = await db.getActiveSuggestions(req.user.id);
        res.json({ success: true, suggestions });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/suggestions/generate', requireAuth, async (req, res) => {
    try {
        const suggestions = await db.generateSuggestions(req.user.id, req.body.triggerType);
        res.json({ success: true, suggestions });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/suggestions/:id/dismiss', requireAuth, async (req, res) => {
    try {
        await db.dismissSuggestion(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// SERVE FLUTTER WEB APP
// ============================================
const flutterWebPath = path.join(__dirname, '../frontend/build/web');
app.use(express.static(flutterWebPath));
app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/track')) return next();
    res.sendFile(path.join(flutterWebPath, 'index.html'));
});

// ============================================
// START SERVER
// ============================================
(async () => {
    try {
        await db.initDatabase();
        await setupEmail();

        app.listen(PORT, () => {
            console.log('');
            console.log('╔══════════════════════════════════════════╗');
            console.log('║       🛡️  SafeTrip Server Running         ║');
            console.log('╠══════════════════════════════════════════╣');
            console.log(`║  🌍  http://localhost:${PORT}               ║`);
            console.log('║  📧  Demo: demo@safetrip.com             ║');
            console.log('║  🔑  Pass: Demo1234!                     ║');
            console.log('║  🗄️   DB:   PostgreSQL                    ║');
            console.log('║  📧  Emails: https://ethereal.email      ║');
            console.log('╚══════════════════════════════════════════╝');
            console.log('');
        });

        // Also listen on port 8080 for Module 4 compatibility
        try {
            const http = require('http');
            const server8080 = http.createServer(app);
            server8080.on('error', (err) => {
                console.log('⚠️  Port 8080 non disponible, serveur actif sur le port ' + PORT);
            });
            server8080.listen(8080, () => {
                console.log('✅ Port 8080 actif pour compatibilité Module 4');
            });
        } catch (_) {}

    } catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
})();
