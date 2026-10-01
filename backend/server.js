/* ============================================
   SafeTrip - Express Server + API Routes
   ============================================ */
const express = require('express');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const path = require('path');
const db = require('./database');

// ============================================
// CONFIG
// ============================================
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'safetrip-secret-key-change-in-production-2024';
const JWT_EXPIRES_IN = '7d';

const app = express();

// ============================================
// MIDDLEWARE
// ============================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiting for auth routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // 20 requests per window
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
    req.token = token;
    next();
}

// Validation helpers
function validateEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validatePassword(password) {
    // Minimum 8 chars, at least 1 uppercase, 1 lowercase, 1 number
    if (password.length < 8) return { valid: false, message: 'Le mot de passe doit contenir au moins 8 caractères' };
    if (!/[A-Z]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins une majuscule' };
    if (!/[a-z]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins une minuscule' };
    if (!/[0-9]/.test(password)) return { valid: false, message: 'Le mot de passe doit contenir au moins un chiffre' };
    return { valid: true };
}

// ============================================
// AUTH ROUTES
// ============================================

// POST /api/auth/login
app.post('/api/auth/login', authLimiter, (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Email et mot de passe requis' });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ success: false, message: 'Format d\'email invalide' });
        }

        // Check failed attempts
        const failedAttempts = db.getRecentFailedAttempts(email);
        if (failedAttempts >= 5) {
            return res.status(429).json({ 
                success: false, 
                message: 'Compte temporairement bloqué. Trop de tentatives échouées.' 
            });
        }

        // Find user
        const user = db.findUserByEmail(email);
        if (!user) {
            db.recordLoginAttempt(email, req.ip, false);
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }

        // Verify password
        const isValid = db.verifyPassword(password, user.password);
        if (!isValid) {
            db.recordLoginAttempt(email, req.ip, false);
            return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect' });
        }

        // Record successful login
        db.recordLoginAttempt(email, req.ip, true);

        // Generate token
        const token = generateToken(user);

        // Create session
        db.createSession(user.id, token, req.ip, req.get('User-Agent'));

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: false, // Set true in production with HTTPS
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        res.json({
            success: true,
            message: 'Connexion réussie!',
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                avatarUrl: user.avatar_url,
                provider: user.provider
            },
            token
        });

    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/signup
app.post('/api/auth/signup', authLimiter, (req, res) => {
    try {
        const { email, password, fullName } = req.body;

        // Validate input
        if (!email || !password || !fullName) {
            return res.status(400).json({ success: false, message: 'Tous les champs sont requis' });
        }

        if (!validateEmail(email)) {
            return res.status(400).json({ success: false, message: 'Format d\'email invalide' });
        }

        const passwordCheck = validatePassword(password);
        if (!passwordCheck.valid) {
            return res.status(400).json({ success: false, message: passwordCheck.message });
        }

        if (fullName.trim().length < 2) {
            return res.status(400).json({ success: false, message: 'Le nom doit contenir au moins 2 caractères' });
        }

        // Create user
        const user = db.createUser({ email, password, fullName: fullName.trim() });

        // Generate token
        const token = generateToken({ ...user, full_name: user.fullName });

        // Create session
        db.createSession(user.id, token, req.ip, req.get('User-Agent'));

        // Set cookie
        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.status(201).json({
            success: true,
            message: 'Compte créé avec succès!',
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
                provider: user.provider
            },
            token
        });

    } catch (err) {
        if (err.message === 'EMAIL_EXISTS') {
            return res.status(409).json({ success: false, message: 'Cet email est déjà utilisé' });
        }
        console.error('Signup error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/forgot-password
app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
    try {
        const { email } = req.body;

        if (!email || !validateEmail(email)) {
            return res.status(400).json({ success: false, message: 'Email valide requis' });
        }

        const user = db.findUserByEmail(email);
        if (!user) {
            // Don't reveal if user exists
            return res.json({ 
                success: true, 
                message: 'Si cet email existe, un code de réinitialisation a été envoyé.' 
            });
        }

        const resetCode = db.createPasswordReset(user.id);

        // In production, send email. Here we return it for demo
        console.log(`🔑 Password reset code for ${email}: ${resetCode}`);

        res.json({
            success: true,
            message: 'Code de réinitialisation envoyé!',
            // Only in demo mode - remove in production:
            demoCode: resetCode
        });

    } catch (err) {
        console.error('Forgot password error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/reset-password
app.post('/api/auth/reset-password', authLimiter, (req, res) => {
    try {
        const { email, code, newPassword } = req.body;

        if (!email || !code || !newPassword) {
            return res.status(400).json({ success: false, message: 'Tous les champs sont requis' });
        }

        const passwordCheck = validatePassword(newPassword);
        if (!passwordCheck.valid) {
            return res.status(400).json({ success: false, message: passwordCheck.message });
        }

        const user = db.verifyResetCode(email, code);
        if (!user) {
            return res.status(400).json({ success: false, message: 'Code invalide ou expiré' });
        }

        // Update password
        db.updatePassword(user.id, newPassword);

        // Invalidate all sessions
        db.deleteAllUserSessions(user.id);

        res.json({ success: true, message: 'Mot de passe réinitialisé avec succès!' });

    } catch (err) {
        console.error('Reset password error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/logout
app.post('/api/auth/logout', requireAuth, (req, res) => {
    try {
        db.deleteSession(req.token);
        res.clearCookie('token');
        res.json({ success: true, message: 'Déconnexion réussie' });
    } catch (err) {
        console.error('Logout error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// GET /api/auth/me - Get current user
app.get('/api/auth/me', requireAuth, (req, res) => {
    try {
        const user = db.findUserById(req.user.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                avatarUrl: user.avatar_url,
                provider: user.provider,
                isVerified: user.is_verified,
                createdAt: user.created_at
            }
        });
    } catch (err) {
        console.error('Get user error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// PUT /api/auth/profile - Update profile
app.put('/api/auth/profile', requireAuth, (req, res) => {
    try {
        const { fullName, avatarUrl } = req.body;
        db.updateUser(req.user.id, { fullName, avatarUrl });

        const updatedUser = db.findUserById(req.user.id);
        res.json({
            success: true,
            message: 'Profil mis à jour',
            user: {
                id: updatedUser.id,
                email: updatedUser.email,
                fullName: updatedUser.full_name,
                avatarUrl: updatedUser.avatar_url
            }
        });
    } catch (err) {
        console.error('Update profile error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/change-password
app.post('/api/auth/change-password', requireAuth, (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'Tous les champs sont requis' });
        }

        const user = db.findUserByEmail(req.user.email);
        if (!db.verifyPassword(currentPassword, user.password)) {
            return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect' });
        }

        const passwordCheck = validatePassword(newPassword);
        if (!passwordCheck.valid) {
            return res.status(400).json({ success: false, message: passwordCheck.message });
        }

        db.updatePassword(req.user.id, newPassword);
        res.json({ success: true, message: 'Mot de passe changé avec succès' });
    } catch (err) {
        console.error('Change password error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// POST /api/auth/social-login (simulated)
app.post('/api/auth/social-login', authLimiter, (req, res) => {
    try {
        const { provider, email, fullName } = req.body;

        if (!provider || !email) {
            return res.status(400).json({ success: false, message: 'Données manquantes' });
        }

        // Check if user exists
        let user = db.findUserByEmail(email);
        
        if (!user) {
            // Create new user from social login
            const result = db.createUser({
                email,
                password: require('crypto').randomBytes(32).toString('hex'), // Random password
                fullName: fullName || email.split('@')[0],
                provider
            });
            user = db.findUserByEmail(email);
        }

        const token = generateToken(user);
        db.createSession(user.id, token, req.ip, req.get('User-Agent'));

        res.cookie('token', token, {
            httpOnly: true,
            secure: false,
            sameSite: 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.json({
            success: true,
            message: `Connexion via ${provider} réussie!`,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.full_name,
                provider: user.provider
            },
            token
        });

    } catch (err) {
        console.error('Social login error:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// ============================================
// PAGE ROUTES
// ============================================

// Check auth status for page routing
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

// Serve pages
app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.get('/forgot-password', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'forgot.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ============================================
// START SERVER
// ============================================
(async () => {
    await db.initDatabase();

    app.listen(PORT, () => {
        console.log('');
        console.log('╔══════════════════════════════════════════╗');
        console.log('║       🛡️  SafeTrip Server Running        ║');
        console.log('╠══════════════════════════════════════════╣');
        console.log(`║  🌐  http://localhost:${PORT}               ║`);
        console.log('║  📧  Demo: demo@safetrip.com             ║');
        console.log('║  🔑  Pass: Demo1234!                     ║');
        console.log('╚══════════════════════════════════════════╝');
        console.log('');
    });
})();

