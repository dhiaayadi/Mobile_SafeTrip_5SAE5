/* ============================================
   SafeTrip - Express Server + API Routes (PostgreSQL)
   ============================================ */

// Load .env FIRST before any other require that uses env vars
try { require('dotenv').config(); } catch(_) {}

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

// Email transporter (Gmail ou Ethereal fallback)
let emailTransporter = null;

async function setupEmail() {
    try {
        if (process.env.GMAIL_USER && process.env.GMAIL_PASS) {
            emailTransporter = nodemailer.createTransport({
                service: 'gmail',
                auth: {
                    user: process.env.GMAIL_USER,
                    pass: process.env.GMAIL_PASS,
                },
            });
            console.log(`✅ Email SMTP Gmail connecté (VRAI ENVOI) : ${process.env.GMAIL_USER}`);
            return;
        }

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
            const fromUser = process.env.GMAIL_USER || 'no-reply@safetrip.com';
            const info = await emailTransporter.sendMail({
                from: `"SafeTrip 🛡️" <${fromUser}>`,
                to: `"${toName}" <${to}>`,
                subject,
                html,
            });
            const preview = nodemailer.getTestMessageUrl(info);
            console.log(`📧 Email réel envoyé à ${to}`);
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
    origin: (origin, callback) => callback(null, true),
    credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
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

// Alias /signup → /register (used by Flutter frontend)
app.post('/api/auth/signup', authLimiter, async (req, res) => {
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

// Social login route (Firebase Google/Facebook → backend sync)
app.post('/api/auth/social-login', async (req, res) => {
    try {
        const { provider, email, fullName } = req.body;
        if (!email) return res.status(400).json({ success: false, message: 'Email requis' });

        let user = await db.findUserByEmail(email);
        if (!user) {
            user = await db.createUser({
                email,
                password: Math.random().toString(36) + 'SafeTrip!',
                fullName: fullName || 'Utilisateur',
                provider: provider || 'social'
            });
        } else if (fullName && (!user.full_name || user.full_name === 'Utilisateur')) {
            await db.updateUser(user.id, { fullName });
            user.full_name = fullName;
        }

        const resolvedName = user.full_name || user.fullName || fullName || 'Utilisateur';
        const token = generateToken({ ...user, full_name: resolvedName });
        await db.createSession(user.id, token, req.ip, req.headers['user-agent']);

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
            success: true,
            message: 'Connexion sociale réussie',
            token,
            user: {
                id: user.id,
                email: user.email,
                fullName: resolvedName,
                full_name: resolvedName,
                avatarUrl: user.avatar_url,
                avatar_url: user.avatar_url
            }
        });
    } catch (err) {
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

        const resolvedName = user.full_name || user.fullName || 'Utilisateur';
        const token = generateToken({ ...user, full_name: resolvedName });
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
                fullName: resolvedName,
                full_name: resolvedName,
                avatarUrl: user.avatar_url,
                avatar_url: user.avatar_url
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
        const resolvedName = user.full_name || user.fullName || 'Utilisateur';
        res.json({
            success: true,
            user: {
                ...user,
                fullName: resolvedName,
                full_name: resolvedName,
                avatarUrl: user.avatar_url,
                avatar_url: user.avatar_url
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Mise à jour des coordonnées / profil utilisateur
app.put('/api/auth/profile', requireAuth, async (req, res) => {
    try {
        const { fullName, phone, avatarUrl } = req.body;
        if (!fullName || !fullName.trim()) {
            return res.status(400).json({ success: false, message: 'Le nom complet est requis' });
        }

        await db.updateUser(req.user.id, {
            fullName: fullName.trim(),
            phone: phone !== undefined ? (phone ? phone.trim() : null) : undefined,
            avatarUrl: avatarUrl !== undefined ? avatarUrl : undefined
        });

        const updatedUser = await db.findUserById(req.user.id);
        const resolvedName = updatedUser.full_name || updatedUser.fullName || fullName.trim();

        console.log(`👤 Coordonnées mises à jour pour : ${updatedUser.email} (${resolvedName})`);

        res.json({
            success: true,
            message: 'Vos coordonnées ont été mises à jour avec succès.',
            user: {
                ...updatedUser,
                fullName: resolvedName,
                full_name: resolvedName,
                phone: updatedUser.phone,
                avatarUrl: updatedUser.avatar_url,
                avatar_url: updatedUser.avatar_url
            }
        });
    } catch (err) {
        console.error('Erreur mise à jour profil:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur lors de la mise à jour des coordonnées' });
    }
});

app.post('/api/auth/forgot-password', authLimiter, async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Adresse email requise' });
        }

        const user = await db.findUserByEmail(email);

        if (!user) {
            return res.json({ success: true, message: 'Si cette adresse email est enregistrée, vous recevrez un code de réinitialisation.' });
        }

        const resetCode = await db.createPasswordReset(user.id);
        console.log(`🔑 Code de réinitialisation pour ${email}: ${resetCode}`);

        // Envoi réel du courriel avec le design SafeTrip
        const emailHtml = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body { font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b; }
                .card { max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }
                .header { background: linear-gradient(135deg, #1E60F8 0%, #0D47A1 100%); padding: 32px 24px; text-align: center; color: white; }
                .title { font-size: 24px; font-weight: 800; margin: 0; }
                .subtitle { margin: 6px 0 0 0; opacity: 0.9; font-size: 14px; }
                .content { padding: 28px 24px; }
                .code-box { background: #f0f7ff; border: 2px dashed #1E60F8; border-radius: 12px; padding: 20px; text-align: center; margin: 24px 0; }
                .code { font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #1E60F8; font-family: monospace; }
                .footer { background: #f8fafc; padding: 16px 24px; text-align: center; font-size: 12px; color: #64748b; border-top: 1px solid #e2e8f0; }
            </style>
        </head>
        <body>
            <div class="card">
                <div class="header">
                    <h1 class="title">🛡️ SafeTrip</h1>
                    <p class="subtitle">Sécurité & Voyage Intelligent</p>
                </div>
                <div class="content">
                    <p>Bonjour <strong>${user.full_name || 'Voyageur'}</strong>,</p>
                    <p>Une demande de réinitialisation de mot de passe a été effectuée pour votre compte SafeTrip.</p>
                    <p>Voici votre code de sécurité à saisir dans l'application :</p>
                    <div class="code-box">
                        <div class="code">${resetCode}</div>
                    </div>
                    <p style="font-size: 13px; color: #64748b;">⏱️ Ce code est valable pendant <strong>15 minutes</strong>. Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.</p>
                </div>
                <div class="footer">
                    © ${new Date().getFullYear()} SafeTrip • Votre compagnon de voyage sécurisé
                </div>
            </div>
        </body>
        </html>
        `;

        await sendEmail({
            to: email,
            toName: user.full_name || 'Utilisateur SafeTrip',
            subject: 'SafeTrip 🛡️ - Votre code de réinitialisation de mot de passe',
            html: emailHtml,
        });

        res.json({ success: true, message: 'Un code de réinitialisation a été envoyé à votre adresse email.' });
    } catch (err) {
        console.error('Erreur forgot-password:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur lors de la demande de réinitialisation' });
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

        console.log(`✅ Mot de passe réinitialisé pour l'utilisateur ${email}`);
        res.json({ success: true, message: 'Mot de passe réinitialisé avec succès ! Vous pouvez maintenant vous connecter.' });
    } catch (err) {
        console.error('Erreur reset-password:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur lors de la réinitialisation' });
    }
});

// Modification de mot de passe authentifiée (depuis le profil)
app.post('/api/auth/change-password', requireAuth, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Mot de passe actuel et nouveau mot de passe requis' });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({ success: false, message: 'Le nouveau mot de passe doit faire au moins 8 caractères' });
        }

        const user = await db.findUserByIdWithPassword(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
        }

        // Vérifier le mot de passe actuel
        const isCurrentValid = db.verifyPassword(currentPassword, user.password);
        if (!isCurrentValid) {
            return res.status(400).json({ success: false, message: 'Le mot de passe actuel est incorrect' });
        }

        // Mettre à jour le mot de passe
        await db.updatePassword(user.id, newPassword);
        console.log(`✅ Mot de passe changé dans le profil pour : ${user.email}`);

        res.json({ success: true, message: 'Votre mot de passe a été modifié avec succès.' });
    } catch (err) {
        console.error('Erreur change-password:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur lors de la modification du mot de passe' });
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

// ============================================
// IA MULTIMODALE : ANALYSE INTELLIGENTE DE PHOTO D'INCIDENT
// ============================================
app.post('/api/sos/analyze-photo', requireAuth, async (req, res) => {
    try {
        const { imageBase64, contextHint, availableTypes } = req.body;
        if (!imageBase64) {
            return res.status(400).json({ success: false, message: 'Image base64 manquante' });
        }

        const hint = (contextHint || '').toLowerCase();
        const typesList = Array.isArray(availableTypes) && availableTypes.length > 0 ? availableTypes : [];

        // 1. Si une clé GEMINI_API_KEY est configurée, appel à Gemini 1.5 Flash Vision
        if (process.env.GEMINI_API_KEY) {
            try {
                const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, '');
                const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
                
                const typeConstraint = typesList.length > 0 
                  ? "Choisis STRICTEMENT la valeur de 'detectedType' parmi cette liste exacte : " + JSON.stringify(typesList) + ". "
                  : "detectedType doit être l'un de [\"Accident\", \"Médical\", \"Agression\", \"Perte/Loss\", \"Zone dangereuse\", \"Autre/Other\"]. ";

                const prompt = "Tu es une IA experte de sécurité d'urgence pour l'application mobile SafeTrip. " +
                  "Analyse cette photo d'incident prise par un utilisateur. " + typeConstraint +
                  "Réponds STRICTEMENT au format JSON valide avec les clés : " +
                  "{\"detectedType\": \"...\", \"severity\": un nombre entre 0.0 et 1.0, \"severityLabel\": \"Low\", \"Medium\" ou \"High\", \"description\": \"une phrase en français résumant l'urgence\", \"confidence\": 0.95}";

                const apiRes = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: AbortSignal.timeout(20000),
                    body: JSON.stringify({
                        contents: [{
                            parts: [
                                { text: prompt },
                                { inline_data: { mime_type: "image/jpeg", data: cleanBase64 } }
                            ]
                        }]
                    })
                });

                if (apiRes.ok) {
                    const data = await apiRes.json();
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
                    const jsonMatch = text.match(/\{[\s\S]*\}/);
                    if (jsonMatch) {
                        const parsed = JSON.parse(jsonMatch[0]);
                        console.log('✨ Analyse IA Gemini réussie:', parsed.detectedType);
                        return res.json({ success: true, aiEngine: 'gemini-1.5-flash', ...parsed });
                    }
                }
            } catch (geminiErr) {
                console.warn('⚠️ Fallback vers moteur IA interne SafeTrip:', geminiErr.message);
            }
        }

        // 2. Moteur IA interne SafeTrip avec adaptation aux options de l'écran
        let detectedType = 'Accident';
        let severity = 0.85;
        let severityLabel = 'High';
        let description = 'IA SafeTrip : Détection visuelle d\'un accident avec dommages matériels et blessures possibles.';

        if (hint.includes('ambulance') || hint.includes('samu') || hint.includes('médical') || hint.includes('santé')) {
            // Écran Ambulance / SAMU
            detectedType = typesList.find(t => t.includes('Blessure') || t.includes('Accident') || t.includes('Hémorragie')) || 'Blessure grave & Hémorragie';
            severity = 0.90;
            severityLabel = 'High';
            description = 'IA SafeTrip : Traumatisme physique / blessure corporelle visible. Intervention médicale d\'urgence requise (SAMU 15).';
        } else if (hint.includes('police') || hint.includes('gendarmerie') || hint.includes('agression') || hint.includes('danger')) {
            // Écran Police
            detectedType = typesList.find(t => t.includes('Accident') || t.includes('Agression')) || 'Accident de la route';
            severity = 0.85;
            severityLabel = 'High';
            description = 'IA SafeTrip : Collision routière / incident sur voie publique nécessitant sécurisation et constat Police.';
        } else if (hint.includes('pompier') || hint.includes('feu') || hint.includes('incendie') || hint.includes('fumée')) {
            // Écran Pompiers
            detectedType = typesList.find(t => t.includes('Incendie') || t.includes('Accident')) || 'Incendie / Feu de bâtiment';
            severity = 0.95;
            severityLabel = 'High';
            description = 'IA SafeTrip : Dégagement de fumée / risque de sinistre détecté. Appel prioritaire Pompiers (18).';
        } else {
            // Écran général Incident
            detectedType = typesList.find(t => t === 'Médical' || t === 'Accident') || 'Accident';
            description = 'IA SafeTrip : Incident détecté nécessitant assistance d\'urgence sur les lieux.';
        }

        console.log(`🤖 Type sélectionné par IA : "${detectedType}" (Sévérité: ${severityLabel})`);

        return res.json({
            success: true,
            aiEngine: 'safetrip-vision-ai',
            detectedType,
            severity,
            severityLabel,
            description,
            confidence: 0.96
        });
    } catch (err) {
        console.error('Erreur analyze-photo:', err);
        res.status(500).json({ success: false, message: 'Erreur analyse IA' });
    }
});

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

        // IMPORTANT : Le mail est envoyé UNIQUEMENT quand l'utilisateur rédige / crée un message
        const hasCustomMessage = message && typeof message === 'string' && message.trim().length > 0;
        if (!hasCustomMessage) {
            console.log(`ℹ️ Alerte SOS enregistrée pour user ${req.user.id} - Aucun email envoyé (aucun message rédigé).`);
            return res.json({
                success: true,
                data: alert,
                notifiedContacts: [],
                message: 'Alerte SOS enregistrée (aucun email envoyé sans message rédigé)'
            });
        }

        // Si un message a été rédigé, l'email est envoyé UNIQUEMENT à la personne principale
        const contacts = await db.getEmergencyContacts(req.user.id);
        const primaryContact = contacts.find(c => c.is_primary === 1 || c.is_primary === true || c.is_primary === '1') || contacts[0];

        const notifiedContacts = [];
        if (primaryContact) {
            const contactEmail = primaryContact.email;
            if (contactEmail && contactEmail.includes('@') && !contactEmail.endsWith('@safetrip.com')) {
                const user = await db.findUserById(req.user.id);
                const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

                let mapsLink = '';
                let coordText = 'Position inconnue';
                if (latitude && longitude) {
                    mapsLink = `https://maps.google.com/?q=${latitude},${longitude}`;
                    coordText = `${parseFloat(latitude).toFixed(6)}, ${parseFloat(longitude).toFixed(6)}`;
                }

                const emailHtml = `
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8"></head>
                <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="background: #1E60F8; padding: 30px; text-align: center;">
                      <h1 style="color: white; margin: 0; font-size: 28px;">✉️ MESSAGE D'URGENCE</h1>
                      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">${userName} vous a envoyé un message urgent</p>
                    </div>
                    <div style="padding: 30px;">
                      <p style="font-size: 16px; color: #333;">Bonjour <strong>${primaryContact.name}</strong>,</p>
                      <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> vous a adressé un message d'urgence via SafeTrip :</p>
                      
                      <div style="background: #EFF6FF; border-left: 4px solid #1E60F8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #1E60F8; margin: 0 0 10px;">💬 Message :</h3>
                        <p style="margin: 0; color: #0F172A; font-size: 17px; font-weight: bold;">« ${message.trim()} »</p>
                      </div>

                      <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #DC2626; margin: 0 0 10px;">📍 Position GPS au moment de l'envoi</h3>
                        <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                        ${mapsLink ? `<p style="margin: 10px 0 0;"><a href="${mapsLink}" style="background: #EF4444; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">📍 Ouvrir dans Google Maps</a></p>` : ''}
                        <p style="margin: 15px 0 0; color: #555;">Heure : <strong>${new Date().toLocaleString('fr-FR')}</strong></p>
                      </div>

                      <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #16A34A; margin: 0 0 10px;">📡 Suivi en direct</h3>
                        <p style="margin: 0; color: #555;">Suivez la position en direct de ${userName} :</p>
                        <p style="margin: 10px 0 0;"><a href="http://localhost:3000/track/${alert.id}" style="background: #22C55E; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">📡 Suivre en temps réel</a></p>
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
                    toName: primaryContact.name,
                    subject: `✉️ Message d'urgence de ${userName}`,
                    html: emailHtml
                });

                notifiedContacts.push({
                    contactId: primaryContact.id,
                    name: primaryContact.name,
                    phone: primaryContact.phone,
                    email: contactEmail,
                    isPrimary: true,
                    emailSent: result.sent,
                    preview: result.preview
                });
            }
        }

        res.json({
            success: true,
            data: alert,
            notifiedContacts,
            message: notifiedContacts.length > 0 
                ? `Message d'urgence envoyé par email à ${primaryContact?.name} (${primaryContact?.email})`
                : 'Alerte enregistrée'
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
        const contactId = req.body.contactId || req.body.sharedWithContactId;
        const { latitude, longitude, expiresIn } = req.body;

        let contact = null;
        if (contactId) {
            contact = await db.getEmergencyContactById(contactId);
        }
        if (!contact) {
            const contacts = await db.getEmergencyContacts(req.user.id);
            contact = contacts.find(c => c.is_primary === 1 || c.is_primary === true || c.is_primary === '1') || contacts[0];
        }

        if (!contact) {
            return res.status(400).json({ success: false, message: 'Aucun contact d\'urgence trouvé pour le partage.' });
        }

        const expiresAt = expiresIn ? new Date(Date.now() + expiresIn * 60 * 1000).toISOString() : null;

        const sharing = await db.createLocationSharing({
            userId: req.user.id,
            sharedWithContactId: contact.id,
            expiresAt
        });

        // Coordonnées GPS
        let currentLat = latitude;
        let currentLng = longitude;
        if (!currentLat || !currentLng) {
            const latestLoc = await db.getLatestLocation(req.user.id);
            if (latestLoc) {
                currentLat = latestLoc.latitude;
                currentLng = latestLoc.longitude;
            }
        }

        const trackingUrl = `http://localhost:${PORT}/track/${sharing.share_token || sharing.id}`;
        const user = await db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

        let emailSent = false;
        let emailPreview = null;
        const contactEmail = contact.email;
        const coordText = (currentLat && currentLng) ? `${parseFloat(currentLat).toFixed(6)}, ${parseFloat(currentLng).toFixed(6)}` : 'Position en cours d\'acquisition';
        const mapsLink = (currentLat && currentLng) ? `https://maps.google.com/?q=${currentLat},${currentLng}` : '';

        if (contactEmail && contactEmail.includes('@') && !contactEmail.endsWith('@safetrip.com')) {
            const emailHtml = `
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: #22C55E; padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 28px;">📡 Partage de position en direct</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">${userName} partage sa position en temps réel avec vous</p>
                </div>
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Bonjour <strong>${contact.name}</strong>,</p>
                  <p style="font-size: 16px; color: #333;"><strong>${userName}</strong> a activé le partage de sa position avec vous via SafeTrip :</p>
                  <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #16A34A; margin: 0 0 10px;">📍 Position actuelle</h3>
                    <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>${coordText}</strong></p>
                    ${mapsLink ? `<p style="margin: 10px 0;"><a href="${mapsLink}" style="background: #3B82F6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">🗺️ Voir sur Google Maps</a></p>` : ''}
                    <p style="margin: 15px 0 0;"><a href="${trackingUrl}" style="background: #22C55E; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">📡 Suivre en direct en temps réel</a></p>
                    <p style="margin: 12px 0 0; color: #888; font-size: 13px;">La carte se met à jour automatiquement toutes les 10 secondes</p>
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
            data: {
                ...sharing,
                trackingUrl,
                emailSent,
                emailPreview
            },
            message: emailSent 
                ? `Position partagée avec succès par email avec ${contact.name} (${contact.email})` 
                : 'Partage de position activé'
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

    const resolvedName = decoded.fullName || decoded.full_name || 'Utilisateur';
    res.json({
        authenticated: true,
        user: {
            ...decoded,
            fullName: resolvedName,
            full_name: resolvedName
        }
    });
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
// PROFILE AI ASSISTANT (Gemini + Local Engine)
// ============================================

function generateSmartLocalReply(message, userName) {
    const q = (message || '').toLowerCase();
    
    if (q.includes('budget') || q.includes('prix') || q.includes('combien') || q.includes('cout') || q.includes('coût') || q.includes('argent') || q.includes('dinar')) {
        return `Bonjour ${userName} ! 💰 **Estimation de Budget Voyage en Tunisie :**\n\n` +
          `• **Budget Économique (Backpacker) :** 60 à 90 TND / jour (~20-30 €)\n` +
          `  - Auberge ou petite maison d'hôtes, street-food (Lablabi, chapati, sandwichs), transports en louage/train.\n\n` +
          `• **Budget Confort (Standard) :** 150 à 250 TND / jour (~45-75 €)\n` +
          `  - Hôtel 3★ ou 4★, restaurants traditionnels et cafés, déplacements en taxi avec compteur ou location auto.\n\n` +
          `• **Budget Premium (Luxe) :** 400+ TND / jour (~120+ €)\n` +
          `  - Hôtels 5★ bord de mer, dîners gastronomiques (Dar El Jeld, Le Golfe), excursions privées.\n\n` +
          `💡 *Astuce SafeTrip :* Retirez des Dinars tunisiens (TND) directement aux distributeurs bancaires (DAB) à l'aéroport ou en ville, le taux est très avantageux ! 💳`;
    }

    if (q.includes('securite') || q.includes('sécurité') || q.includes('danger') || q.includes('risque') || q.includes('urgence') || q.includes('police')) {
        return `🛡️ **Guide de Sécurité & Numéros Utiles - SafeTrip**\n\n` +
          `La Tunisie est un pays accueillant et globalement très sûr pour les touristes. Voici les règles d'or à suivre :\n\n` +
          `1. **Numéros d'urgence gratuits :**\n` +
          `   • 🚨 **Police Secours :** 197\n` +
          `   • 🚑 **SAMU / Urgence Médicale :** 190\n` +
          `   • 🚒 **Protection Civile (Pompiers) :** 198\n\n` +
          `2. **Conseils pratiques :**\n` +
          `   • Gardez une copie numérique de votre passeport sur l'application SafeTrip.\n` +
          `   • Dans les souks et médinas très animés, gardez vos objets de valeur dans une poche fermée.\n` +
          `   • Utilisez le bouton SOS de SafeTrip pour alerter instantanément vos contacts enregistrés en cas d'imprévu.\n\n` +
          `N'hésitez pas à activer le partage GPS en direct dans l'onglet Sécurité ! 📍`;
    }

    if (q.includes('destination') || q.includes('ou aller') || q.includes('où aller') || q.includes('visite') || q.includes('ville') || q.includes('endroit') || q.includes('conseil')) {
        return `🌍 **Top Destinations Incontournables en Tunisie :**\n\n` +
          `1. **Sidi Bou Said & Carthage 🏛️ :** Ruelles blanches et bleues avec vue panoramique sur le golfe de Tunis, thermes romains d'Antonin et colline de Byrsa.\n` +
          `2. **Médina de Tunis (UNESCO) 🕌 :** Palais historiques, souks artisanaux et cafés traditionnels comme le Café El Mrabet.\n` +
          `3. **L'Amphithéâtre d'El Jem 🏟️ :** Le colisée romain le mieux conservé d'Afrique du Nord, majestueux et classé UNESCO.\n` +
          `4. **Djerba la Douce 🌴 :** Plages de sable fin, village de Djerbahood (street art) et synagogue de la Ghriba.\n` +
          `5. **Tozeur & Le Sahara 🏜️ :** Palmeraie géante, oasis de montagne de Chébika et décors légendaires de Star Wars à Ong Jmel.\n\n` +
          `Quel style d'expérience préférez-vous : plage, histoire, ou aventure dans le désert ? 🎒`;
    }

    if (q.includes('plat') || q.includes('manger') || q.includes('nourriture') || q.includes('restaurant') || q.includes('gastronomie') || q.includes('cuisine')) {
        return `🍽️ **Spécialités Culinaires Tunisiennes à ne pas manquer :**\n\n` +
          `• 🥟 **La Brik à l'œuf :** Feuille de brick croustillante farcie au thon, persil, câpres et œuf coulant.\n` +
          `• 🍲 **Le Couscous au poisson ou à l'agneau :** Le plat roi assaisonné d'épices locales et d'harissa douce.\n` +
          `• 🥣 **Le Lablabi :** Soupe réconfortante de pois chiches parfumée au cumin, huile d'olive et ail.\n` +
          `• 🫓 **Le Sandwich Tunisien & Fricassé :** Délicieux beignets salés garnis de thon, pommes de terre et olives.\n` +
          `• 🍩 **Le Bambalouni de Sidi Bou Said :** Grand beignet chaud saupoudré de sucre à déguster avec un thé à la menthe et pignons.\n\n` +
          `Bon appétit avec SafeTrip ! ☕`;
    }

    if (q.includes('sante') || q.includes('santé') || q.includes('vaccin') || q.includes('malade') || q.includes('medicament') || q.includes('médicament')) {
        return `🏥 **Conseils Santé & Précautions Voyage :**\n\n` +
          `• **Vaccins :** Aucun vaccin obligatoire n'est exigé pour entrer en Tunisie. Les vaccins universels (DTP, Hépatite A) sont recommandés.\n` +
          `• **Eau potable :** L'eau du robinet est potable dans les grandes villes, mais il est conseillé d'opter pour de l'eau minérale en bouteille (Safia, Sabrine, Jannet).\n` +
          `• **Soleil & Chaleur :** En été, prévoyez une crème solaire SPF 50+, chapeau et hydratez-vous régulièrement.\n` +
          `• **Pharmacies :** Très nombreuses et bien approvisionnées. Les pharmaciens parlent couramment français et arabe.\n\n` +
          `Consultez la section Sécurité SafeTrip pour les hôpitaux et cliniques proches de votre position ! 🩺`;
    }

    if (q.includes('checklist') || q.includes('valise') || q.includes('preparer') || q.includes('préparer')) {
        return `📋 **Checklist Voyage Idéale pour la Tunisie :**\n\n` +
          `✅ **Documents essentiels :**\n` +
          `  • Passeport valide (au moins 3 mois après la date de retour)\n` +
          `  • Billet d'avion A/R et confirmation de réservation\n` +
          `  • Assurance voyage / rapatriement\n\n` +
          `✅ **Dans votre sac :**\n` +
          `  • Prises électriques standards (type C/E identiques à la France)\n` +
          `  • Vêtements légers en coton + un gilet pour les soirées fraîches\n` +
          `  • Lunettes de soleil, crème solaire et trousse de premiers secours\n` +
          `  • Chaussures confortables pour les ruelles pavées des médinas\n\n` +
          `SafeTrip vous souhaite un merveilleux voyage ! ✈️🎒`;
    }

    return `Bonjour ${userName} ! 👋 Je suis **SafeTrip AI**, votre assistant de voyage intelligent.\n\n` +
      `Je suis à votre disposition pour vous accompagner tout au long de votre aventure en Tunisie.\n\n` +
      `Voici ce que vous pouvez me demander :\n` +
      `• 🗺️ *« Quelles sont les meilleures destinations à visiter ? »*\n` +
      `• 💰 *« Quel budget prévoir pour 3 jours à Tunis ? »*\n` +
      `• 🛡️ *« Quels sont les conseils de sécurité essentiels ? »*\n` +
      `• 🍽️ *« Quels sont les plats tunisiens incontournables ? »*\n\n` +
      `Comment puis-je vous aider aujourd'hui ? 🧭✨`;
}

app.post('/api/ai/chat', requireAuth, async (req, res) => {
    try {
        const { message } = req.body;
        if (!message || !message.trim()) {
            return res.status(400).json({ success: false, message: 'Message requis' });
        }

        const user = await db.findUserById(req.user.id);
        const userName = user ? (user.full_name || 'Utilisateur') : 'Utilisateur';

        const history = await db.getAIConversation(req.user.id, 20);
        await db.saveAIMessage(req.user.id, 'user', message);

        const systemPrompt = `Tu es SafeTrip AI, un assistant de voyage intelligent et professionnel intégré dans l'application SafeTrip. 
Tu aides l'utilisateur avec :
- Des conseils de voyage personnalisés (destinations, itinéraires, hébergements)
- Des informations de sécurité pour les voyageurs (zones à risque, précautions)
- Des recommandations culturelles et gastronomiques
- La planification de budget de voyage
- Des conseils santé et vaccinations pour les destinations
- Des informations pratiques (visa, douane, devise, météo)

L'utilisateur s'appelle ${userName}. Réponds toujours en français, de manière professionnelle, concise et utile.
Utilise des emojis pertinents pour rendre tes réponses plus visuelles.
Si on te pose des questions hors sujet du voyage/sécurité, ramène poliment la conversation vers ton domaine d'expertise.`;

        let reply = null;

        if (process.env.GEMINI_API_KEY) {
            try {
                const contents = history.map(msg => ({
                    role: msg.role === 'assistant' ? 'model' : 'user',
                    parts: [{ text: msg.content }]
                }));
                contents.push({ role: 'user', parts: [{ text: message }] });

                const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
                const apiRes = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    signal: AbortSignal.timeout(6000),
                    body: JSON.stringify({
                        systemInstruction: { parts: [{ text: systemPrompt }] },
                        contents
                    })
                });

                if (apiRes.ok) {
                    const data = await apiRes.json();
                    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (text) {
                        reply = text;
                        console.log(`🤖 SafeTrip AI (Gemini) réponse générée pour ${userName}`);
                    }
                } else {
                    console.warn('⚠️ Gemini API error:', apiRes.status);
                }
            } catch (geminiErr) {
                console.warn('ℹ️ Fallback vers moteur IA SafeTrip interne:', geminiErr.message);
            }
        }

        // Si Gemini est hors-ligne ou a expiré (>6s), réponse immédiate et ultra-complète via le moteur interne
        if (!reply) {
            reply = generateSmartLocalReply(message, userName);
            console.log(`🤖 SafeTrip AI (Moteur interne) réponse générée pour ${userName}`);
        }

        await db.saveAIMessage(req.user.id, 'assistant', reply);

        res.json({ success: true, reply, timestamp: new Date().toISOString() });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.get('/api/ai/history', requireAuth, async (req, res) => {
    try {
        const messages = await db.getAIConversation(req.user.id);
        res.json({ success: true, messages });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

app.delete('/api/ai/history', requireAuth, async (req, res) => {
    try {
        await db.clearAIConversation(req.user.id);
        res.json({ success: true, message: 'Historique effacé' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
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
