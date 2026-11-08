/* ============================================
   SafeTrip - Express Server + API Routes
   ============================================ */
const express = require('express');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const cors = require('cors');
const nodemailer = require('nodemailer');
const db = require('./database');

// ============================================
// CONFIG
// ============================================
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'safetrip-secret-key-change-in-production-2024';
const JWT_EXPIRES_IN = '7d';

const app = express();

// Email transporter (Ethereal - free test SMTP, no account needed)
let emailTransporter = null;

async function setupEmail() {
    try {
        // Try Ethereal (auto-creates fake SMTP account, logs preview URL to console)
        const testAccount = await nodemailer.createTestAccount();
        emailTransporter = nodemailer.createTransport({
            host: 'smtp.ethereal.email',
            port: 587,
            secure: false,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass,
            },
        });
        console.log('✅ Email SMTP ready (Ethereal test)');
        console.log(`   📧 Test email account: ${testAccount.user}`);
        console.log('   📬 Preview emails at: https://ethereal.email/messages');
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
app.use(cors({
    origin: '*',
    credentials: true
}));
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

// Auth middleware
function requireAuth(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ success: false, message: 'Non authentifié' });
    }

    const decoded = verifyToken(token);
    if (!decoded) {
        return res.status(401).json({ success: false, message: 'Token invalide ou expiré' });
    }

    // Check session in DB
    const session = db.findSession(token);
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

        const user = db.createUser({ email, password, fullName });
        const token = generateToken(user);
        
        db.createSession(user.id, token, req.ip, req.headers['user-agent']);
        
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

        const recentFailed = db.getRecentFailedAttempts(email);
        if (recentFailed >= 5) {
            return res.status(429).json({ success: false, message: 'Compte temporairement bloqué. Réessayez dans 15 minutes.' });
        }

        const user = db.findUserByEmail(email);
        
        if (!user || !db.verifyPassword(password, user.password)) {
            db.recordLoginAttempt(email, req.ip, false);
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }

        db.recordLoginAttempt(email, req.ip, true);
        
        const token = generateToken(user);
        db.createSession(user.id, token, req.ip, req.headers['user-agent']);
        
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

app.post('/api/auth/logout', (req, res) => {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    if (token) {
        db.deleteSession(token);
    }
    res.clearCookie('token');
    res.json({ success: true, message: 'Déconnexion réussie' });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
    try {
        const user = db.findUserById(req.user.id);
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
        const user = db.findUserByEmail(email);
        
        if (!user) {
            return res.json({ success: true, message: 'Si cet email existe, un code a été envoyé.' });
        }

        const resetCode = db.createPasswordReset(user.id);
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

        const user = db.verifyResetCode(email, code);
        if (!user) {
            return res.status(400).json({ success: false, message: 'Code invalide ou expiré' });
        }

        db.updatePassword(user.id, newPassword);
        db.deleteAllUserSessions(user.id);

        res.json({ success: true, message: 'Mot de passe réinitialisé avec succès' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// EMERGENCY CONTACTS
// ============================================

app.get('/api/emergency-contacts', requireAuth, (req, res) => {
    try {
        const contacts = db.getEmergencyContacts(req.user.id);
        res.json({ success: true, data: contacts });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.post('/api/emergency-contacts', requireAuth, (req, res) => {
    try {
        const { name, phone, email, relationship, isPrimary } = req.body;
        
        if (!name || !phone) {
            return res.status(400).json({ success: false, message: 'Nom et téléphone requis' });
        }

        const contact = db.createEmergencyContact({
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

app.put('/api/emergency-contacts/:id', requireAuth, (req, res) => {
    try {
        const contact = db.updateEmergencyContact(req.params.id, req.body);
        res.json({ success: true, data: contact });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.delete('/api/emergency-contacts/:id', requireAuth, (req, res) => {
    try {
        db.deleteEmergencyContact(req.params.id);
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
        
        const alert = db.createSOSAlert({
            userId: req.user.id,
            latitude: latitude || null,
            longitude: longitude || null,
            alertType: alertType || 'general',
            message: message || null
        });

        if (latitude && longitude) {
            db.saveLocation(req.user.id, latitude, longitude);
        }

        // Get the user's emergency contacts to notify them
        const contacts = db.getEmergencyContacts(req.user.id);
        const user = db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

        // Build Google Maps link if coordinates provided
        let mapsLink = '';
        let coordText = 'Position inconnue';
        if (latitude && longitude) {
            mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
            coordText = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        }

        // Send email to all contacts
        const notifiedContacts = [];
        for (const contact of contacts) {
            const contactEmail = contact.email || `${contact.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'contact'}@safetrip.com`;
            if (contactEmail) {
                const emailHtml = `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8"></head>
                <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="background: #EF4444; padding: 30px; text-align: center;">
                      <h1 style="color: white; margin: 0; font-size: 32px;">🆘 ALERTE SOS</h1>
                      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 18px;">${userName} a besoin d'aide !</p>
                    </div>
                    <div style="padding: 30px;">
                      <p style="font-size: 16px; color: #333;">Bonjour <strong>${contact.name}</strong>,</p>
                      <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> a déclenché une alerte SOS via l'application SafeTrip.</p>
                      
                      <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #DC2626; margin: 0 0 10px;">📍 Position GPS</h3>
                        <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                        ${mapsLink ? `<p style="margin: 10px 0 0;"><a href="${mapsLink}" style="background: #EF4444; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">📍 Voir sur Google Maps</a></p>` : ''}
                        <p style="margin: 15px 0 0; color: #555;">Heure de l'alerte : <strong>${new Date().toLocaleString('fr-FR')}</strong></p>
                        ${message ? `<p style="margin: 10px 0 0; color: #555;">Message : <strong>${message}</strong></p>` : ''}
                      </div>

                      <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #16A34A; margin: 0 0 10px;">🗺️ Suivi en temps réel</h3>
                        <p style="margin: 0; color: #555;">Suivez la position en direct de ${userName} en cliquant ci-dessous :</p>
                        <p style="margin: 10px 0 0;"><a href="http://localhost:3000/track/${alert.id}" style="background: #22C55E; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">🟢 Suivre en temps réel</a></p>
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
                    subject: `🆘 ALERTE SOS - ${userName} a besoin d'aide !`,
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

app.get('/api/sos/alerts', requireAuth, (req, res) => {
    try {
        const alerts = db.getSOSAlerts(req.user.id);
        res.json({ success: true, data: alerts });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/sos/alerts/:id/resolve', requireAuth, (req, res) => {
    try {
        const alert = db.updateSOSAlertStatus(req.params.id, 'resolved');
        res.json({ success: true, data: alert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/sos/active', requireAuth, (req, res) => {
    try {
        const alert = db.getActiveSOSAlert(req.user.id);
        res.json({ success: true, data: alert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// INCIDENTS
// ============================================

app.post('/api/incidents', requireAuth, (req, res) => {
    try {
        const { type, description, latitude, longitude, photoUrl } = req.body;
        
        if (!type) {
            return res.status(400).json({ success: false, message: 'Type d\'incident requis' });
        }

        const incident = db.createIncident({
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

app.get('/api/incidents', requireAuth, (req, res) => {
    try {
        const incidents = db.getIncidents(req.user.id);
        res.json({ success: true, data: incidents });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/incidents/nearby', (req, res) => {
    try {
        const { lat, lng, radius } = req.query;
        const incidents = db.getNearbyIncidents(
            parseFloat(lat), 
            parseFloat(lng), 
            parseFloat(radius) || 10
        );
        res.json({ success: true, data: incidents });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// SAFE ZONES
// ============================================

app.post('/api/safe-zones', requireAuth, (req, res) => {
    try {
        const { name, latitude, longitude, radius } = req.body;
        
        if (!name || !latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'Nom, latitude et longitude requis' });
        }

        const zone = db.createSafeZone({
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

app.get('/api/safe-zones', requireAuth, (req, res) => {
    try {
        const safeZones = db.getSafeZones(req.user.id);
        res.json({ success: true, data: safeZones });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.put('/api/safe-zones/:id', requireAuth, (req, res) => {
    try {
        const safeZone = db.updateSafeZone(req.params.id, req.body);
        res.json({ success: true, data: safeZone });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.delete('/api/safe-zones/:id', requireAuth, (req, res) => {
    try {
        db.deleteSafeZone(req.params.id);
        res.json({ success: true, message: 'Zone de sécurité supprimée' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// LOCATION TRACKING
// ============================================

// Save a location update (called by Flutter on every GPS change)
app.post('/api/location/update', requireAuth, (req, res) => {
    try {
        const { latitude, longitude } = req.body;
        if (!latitude || !longitude) {
            return res.status(400).json({ success: false, message: 'Latitude et longitude requises' });
        }
        db.saveLocation(req.user.id, latitude, longitude);
        res.json({ success: true, message: 'Position mise à jour' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Get location history
app.get('/api/location/history', requireAuth, (req, res) => {
    try {
        const limit = req.query.limit ? parseInt(req.query.limit) : 50;
        const history = db.getLocationHistory(req.user.id, limit);
        res.json({ success: true, data: history });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Get latest/current location
app.get('/api/location/latest', requireAuth, (req, res) => {
    try {
        const location = db.getLatestLocation(req.user.id);
        res.json({ success: true, data: location });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Get latest location by share token (public - no auth, used by tracking page)
app.get('/api/location/latest-by-token', (req, res) => {
    try {
        const { token } = req.query;
        if (!token) return res.status(400).json({ success: false, message: 'Token requis' });
        
        let userId = null;
        const sharing = db.getLocationSharingByToken(token);
        if (sharing) {
            userId = sharing.user_id;
        } else {
            const alert = db.getSOSAlertById(token);
            if (alert) {
                userId = alert.user_id;
            }
        }
        if (!userId) return res.status(404).json({ success: false, message: 'Lien expiré ou invalide' });
        
        const location = db.getLatestLocation(userId);
        const user = db.findUserById(userId);
        res.json({ 
            success: true, 
            data: location,
            userName: user ? user.full_name : 'Utilisateur',
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Start location sharing with a contact - sends email with tracking link
app.post('/api/location/share', requireAuth, async (req, res) => {
    try {
        const { sharedWithContactId, expiresAt } = req.body;
        if (!sharedWithContactId) {
            return res.status(400).json({ success: false, message: 'ID du contact requis' });
        }

        const data = { 
            userId: req.user.id, 
            sharedWithContactId, 
            expiresAt: expiresAt || null
        };
        const sharing = db.createLocationSharing(data);
        
        // Get contact info to send email
        const contact = db.getEmergencyContactById(sharedWithContactId);
        const user = db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Votre proche');
        
        // Get current position for email
        const latestLoc = db.getLatestLocation(req.user.id);
        let mapsLink = '';
        let coordText = 'Position en attente...';
        if (latestLoc) {
            mapsLink = `https://maps.google.com/?q=${latestLoc.latitude},${latestLoc.longitude}`;
            coordText = `${latestLoc.latitude.toFixed(6)}, ${latestLoc.longitude.toFixed(6)}`;
        }

        const trackingUrl = `http://localhost:3000/track/${sharing.share_token}`;
        let emailSent = false;
        let emailPreview = null;
        
        const contactEmail = contact ? (contact.email || `${contact.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'contact'}@safetrip.com`) : null;
        
        if (contact && contactEmail) {
            const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: #22C55E; padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 28px;">📍 Partage de position</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">${userName} partage sa position avec vous</p>
                </div>
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Bonjour <strong>${contact.name}</strong>,</p>
                  <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> partage sa position en temps réel via SafeTrip.</p>
                  
                  <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #16A34A; margin: 0 0 10px;">📍 Position actuelle</h3>
                    <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                    ${mapsLink ? `<p style="margin: 10px 0;"><a href="${mapsLink}" style="background: #3B82F6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold;">🗺️ Voir sur Google Maps</a></p>` : ''}
                    <p style="margin: 10px 0 0;"><a href="${trackingUrl}" style=npm"background: #22C55E; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px;">🟢 Suivre en temps réel</a></p>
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
                subject: `📍 ${userName} partage sa position avec vous`,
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

app.put('/api/location/share/:id/stop', requireAuth, (req, res) => {
    try {
        const sharing = db.stopLocationSharing(req.params.id);
        res.json({ success: true, data: sharing });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/location/sharing', requireAuth, (req, res) => {
    try {
        const sharing = db.getActiveLocationSharing(req.user.id);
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

app.get('/api/auth/check', (req, res) => {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.json({ authenticated: false });

    const decoded = verifyToken(token);
    const session = decoded ? db.findSession(token) : null;

    if (!decoded || !session) {
        res.clearCookie('token');
        return res.json({ authenticated: false });
    }

    res.json({ authenticated: true, user: decoded });
});

// ============================================
// LIVE TRACKING PAGE  /track/:token
// ============================================

app.get('/track/:token', (req, res) => {
    const { token } = req.params;
    
    let userId = null;
    const sharing = db.getLocationSharingByToken(token);
    if (sharing) {
        userId = sharing.user_id;
    } else {
        const alert = db.getSOSAlertById(token);
        if (alert) {
            userId = alert.user_id;
        }
    }

    if (!userId) {
        return res.status(404).send(`
            <!DOCTYPE html>
            <html><head><meta charset="utf-8"><title>SafeTrip - Lien invalide</title></head>
            <body style="font-family:Arial;text-align:center;padding:50px;background:#0A0E27;color:white;">
              <h1>🛡️ SafeTrip</h1>
              <p style="color:#EF4444;font-size:20px;">Ce lien de suivi est expiré ou invalide.</p>
            </body></html>
        `);
    }

    const user = db.findUserById(userId);
    const userName = user ? user.full_name : 'Votre proche';
    const latestLoc = db.getLatestLocation(userId);
    const defaultLat = latestLoc ? latestLoc.latitude : 48.8566;
    const defaultLng = latestLoc ? latestLoc.longitude : 2.3522;

    res.send(`<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SafeTrip - Suivi de ${userName}</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #0A0E27; color: white; height: 100vh; display: flex; flex-direction: column; }
    #header { background: linear-gradient(135deg, #1A1F3D, #141933); padding: 12px 20px; display: flex; align-items: center; gap: 12px; box-shadow: 0 2px 10px rgba(0,0,0,0.5); }
    #header h1 { font-size: 18px; color: white; }
    #header .badge { background: #22C55E; color: white; border-radius: 20px; padding: 4px 12px; font-size: 13px; font-weight: bold; animation: pulse 2s infinite; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.7} }
    #map { flex: 1; }
    #footer { background: #141933; padding: 10px 20px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    #coords { font-size: 13px; color: #aaa; }
    #last-update { font-size: 12px; color: #22C55E; }
    .user-avatar { width: 36px; height: 36px; background: #2563EB; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 18px; }
  </style>
</head>
<body>
  <div id="header">
    <div class="user-avatar">👤</div>
    <div>
      <h1>📍 ${userName}</h1>
      <div style="color:#aaa;font-size:13px;">Suivi en temps réel via SafeTrip</div>
    </div>
    <div style="margin-left:auto;" class="badge">🟢 EN DIRECT</div>
  </div>
  <div id="map"></div>
  <div id="footer">
    <div id="coords">Coordonnées : chargement...</div>
    <div id="last-update">Mise à jour : --</div>
  </div>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const TOKEN = '${token}';
    const map = L.map('map').setView([${defaultLat}, ${defaultLng}], 15);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    const icon = L.divIcon({
      html: '<div style="background:#EF4444;width:20px;height:20px;border-radius:50%;border:3px solid white;box-shadow:0 0 10px rgba(239,68,68,0.8);"></div>',
      iconAnchor: [10, 10]
    });

    let marker = L.marker([${defaultLat}, ${defaultLng}], { icon }).addTo(map)
      .bindPopup('<b>${userName}</b><br>Position actuelle').openPopup();

    let circle = L.circle([${defaultLat}, ${defaultLng}], { radius: 30, color: '#EF4444', fillColor: '#EF4444', fillOpacity: 0.15 }).addTo(map);

    async function fetchPosition() {
      try {
        const resp = await fetch('/api/location/latest-by-token?token=' + TOKEN);
        const data = await resp.json();
        if (data.success && data.data) {
          const { latitude: lat, longitude: lng } = data.data;
          marker.setLatLng([lat, lng]);
          circle.setLatLng([lat, lng]);
          document.getElementById('coords').textContent = 'Coordonnées : ' + lat.toFixed(6) + ', ' + lng.toFixed(6);
          document.getElementById('last-update').textContent = 'Mis à jour : ' + new Date().toLocaleTimeString('fr-FR');
        }
      } catch(e) {}
    }

    fetchPosition();
    setInterval(fetchPosition, 3000); // Refresh every 3 seconds
  </script>
</body>
</html>`);
});

// ============================================
// MODULE 4 - ACTIVITIES & PLACES (Fatma & Eya)
// ============================================

app.get('/api/module4/activities', (req, res) => {
    try {
        const activities = db.getAllActivities();
        res.json({ success: true, activities });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/activities/category/:category', (req, res) => {
    try {
        const activities = db.getActivitiesByCategory(req.params.category);
        res.json({ success: true, activities });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/activities/search', (req, res) => {
    try {
        const activities = db.searchActivities(req.query.q || '');
        res.json({ success: true, activities });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/activities/:id', (req, res) => {
    try {
        const activity = db.getActivityById(req.params.id);
        if (!activity) return res.status(404).json({ success: false, message: 'Activité non trouvée' });
        res.json({ success: true, activity });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - PREFERENCES
// ============================================

app.get('/api/module4/preferences', requireAuth, (req, res) => {
    try {
        const preferences = db.getUserPreferences(req.user.id);
        res.json({ success: true, preferences });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/preferences', requireAuth, (req, res) => {
    try {
        const preferences = db.saveUserPreferences(req.user.id, req.body);
        res.json({ success: true, preferences });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - FAVORITES
// ============================================

app.get('/api/module4/favorites', requireAuth, (req, res) => {
    try {
        const favorites = db.getUserFavorites(req.user.id);
        res.json({ success: true, favorites });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/favorites', requireAuth, (req, res) => {
    try {
        const { activityId, notes } = req.body;
        if (!activityId) return res.status(400).json({ success: false, message: 'activityId requis' });
        const fav = db.addFavorite(req.user.id, activityId, notes);
        res.json({ success: true, favorite: fav });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/favorites/:id', requireAuth, (req, res) => {
    try {
        db.removeFavorite(req.params.id, req.user.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/favorites/check/:activityId', requireAuth, (req, res) => {
    try {
        const isFav = db.isFavorite(req.user.id, req.params.activityId);
        res.json({ success: true, isFavorite: isFav });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - TRAVEL JOURNALS
// ============================================

app.get('/api/module4/journals', requireAuth, (req, res) => {
    try {
        const journals = db.getUserJournals(req.user.id);
        res.json({ success: true, journals });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/journals/:id', requireAuth, (req, res) => {
    try {
        const journal = db.getJournalById(req.params.id);
        if (!journal) return res.status(404).json({ success: false, message: 'Carnet non trouvé' });
        res.json({ success: true, journal });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/journals', requireAuth, (req, res) => {
    try {
        const journal = db.createJournal(req.user.id, req.body);
        res.json({ success: true, journal });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/journals/:id', requireAuth, (req, res) => {
    try {
        const journal = db.updateJournal(req.params.id, req.body);
        res.json({ success: true, journal });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/journals/:id', requireAuth, (req, res) => {
    try {
        db.deleteJournal(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - MEMORIES
// ============================================

app.get('/api/module4/memories/journal/:journalId', requireAuth, (req, res) => {
    try {
        const memories = db.getMemoriesByJournal(req.params.journalId);
        res.json({ success: true, memories });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/memories/journal/:journalId', requireAuth, (req, res) => {
    try {
        const memory = db.createMemory(req.user.id, req.params.journalId, req.body);
        res.json({ success: true, memory });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/memories/:id', requireAuth, (req, res) => {
    try {
        const memory = db.updateMemory(req.params.id, req.body);
        res.json({ success: true, memory });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/memories/:id', requireAuth, (req, res) => {
    try {
        db.deleteMemory(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - EVALUATIONS
// ============================================

app.get('/api/module4/evaluations', requireAuth, (req, res) => {
    try {
        const evaluations = db.getUserEvaluations(req.user.id);
        res.json({ success: true, evaluations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/evaluations/activity/:activityId', (req, res) => {
    try {
        const evaluations = db.getActivityEvaluations(req.params.activityId);
        res.json({ success: true, evaluations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/evaluations', requireAuth, (req, res) => {
    try {
        const evaluation = db.createEvaluation(req.user.id, req.body);
        res.json({ success: true, evaluation });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.delete('/api/module4/evaluations/:id', requireAuth, (req, res) => {
    try {
        db.deleteEvaluation(req.params.id);
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

// ============================================
// MODULE 4 - RECOMMENDATIONS & SUGGESTIONS
// ============================================

app.get('/api/module4/recommendations', requireAuth, (req, res) => {
    try {
        const recommendations = db.getUserRecommendations(req.user.id);
        res.json({ success: true, recommendations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/recommendations/refresh', requireAuth, (req, res) => {
    try {
        const recommendations = db.refreshUserRecommendations(req.user.id);
        res.json({ success: true, recommendations });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.get('/api/module4/suggestions', requireAuth, (req, res) => {
    try {
        const suggestions = db.getActiveSuggestions(req.user.id);
        res.json({ success: true, suggestions });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.post('/api/module4/suggestions/generate', requireAuth, (req, res) => {
    try {
        const suggestions = db.generateSuggestions(req.user.id, req.body.triggerType);
        res.json({ success: true, suggestions });
    } catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
});

app.put('/api/module4/suggestions/:id/dismiss', requireAuth, (req, res) => {
    try {
        db.dismissSuggestion(req.params.id);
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
    await db.initDatabase();
    await setupEmail();

    app.listen(PORT, () => {
        console.log('');
        console.log('╔══════════════════════════════════════════╗');
        console.log('║       🛡️  SafeTrip Server Running        ║');
        console.log('╠══════════════════════════════════════════╣');
        console.log(`║  🌐  http://localhost:${PORT}               ║`);
        console.log('║  📧  Demo: demo@safetrip.com             ║');
        console.log('║  🔑  Pass: Demo1234!                     ║');
        console.log('║  📬  Emails: https://ethereal.email      ║');
        console.log('╚══════════════════════════════════════════╝');
        console.log('');
    });

    // Also listen on port 8080 for Spring Boot Module 4 compatibility if available
    try {
        const http = require('http');
        const server8080 = http.createServer(app);
        server8080.on('error', (err) => {
            console.log('ℹ️  Port 8080 non disponible ou réservé, serveur actif sur le port ' + PORT);
        });
        server8080.listen(8080, () => {
            console.log('✅ Port 8080 actif pour compatibilité Module 4');
        });
    } catch (_) {}
})();
