/* ============================================
   SafeTrip Login - JavaScript
   Splash animation, particles, form logic
   ============================================ */

// ============================================
// PARTICLE BACKGROUND
// ============================================
class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.mouse = { x: 0, y: 0, radius: 120 };
        this.resize();
        this.init();
        this.bindEvents();
        this.animate();
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    init() {
        const count = Math.floor((this.canvas.width * this.canvas.height) / 12000);
        this.particles = [];
        for (let i = 0; i < count; i++) {
            this.particles.push(this.createParticle());
        }
    }

    createParticle() {
        const size = Math.random() * 3 + 0.5;
        return {
            x: Math.random() * this.canvas.width,
            y: Math.random() * this.canvas.height,
            size: size,
            baseSize: size,
            speedX: (Math.random() - 0.5) * 0.4,
            speedY: (Math.random() - 0.5) * 0.4,
            opacity: Math.random() * 0.4 + 0.1,
            baseOpacity: Math.random() * 0.4 + 0.1,
            hue: Math.random() * 40 + 200, // blue-cyan range
            pulse: Math.random() * Math.PI * 2,
            pulseSpeed: Math.random() * 0.02 + 0.005,
        };
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.resize();
            this.init();
        });

        window.addEventListener('mousemove', (e) => {
            this.mouse.x = e.clientX;
            this.mouse.y = e.clientY;
        });
    }

    drawParticle(p) {
        const ctx = this.ctx;
        p.pulse += p.pulseSpeed;
        const pulseFactor = Math.sin(p.pulse) * 0.3 + 1;
        const currentSize = p.baseSize * pulseFactor;
        const currentOpacity = p.baseOpacity * (0.7 + Math.sin(p.pulse) * 0.3);

        // Mouse interaction
        const dx = p.x - this.mouse.x;
        const dy = p.y - this.mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.mouse.radius) {
            const force = (this.mouse.radius - dist) / this.mouse.radius;
            p.x += dx * force * 0.02;
            p.y += dy * force * 0.02;
            p.size = currentSize * (1 + force * 0.5);
            p.opacity = Math.min(currentOpacity * (1 + force), 0.8);
        } else {
            p.size = currentSize;
            p.opacity = currentOpacity;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 70%, 70%, ${p.opacity})`;
        ctx.fill();

        // Glow effect for larger particles
        if (p.baseSize > 1.5) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 2.5, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.5);
            gradient.addColorStop(0, `hsla(${p.hue}, 80%, 75%, ${p.opacity * 0.3})`);
            gradient.addColorStop(1, `hsla(${p.hue}, 80%, 75%, 0)`);
            ctx.fillStyle = gradient;
            ctx.fill();
        }
    }

    connectParticles() {
        const ctx = this.ctx;
        const maxDist = 100;
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < maxDist) {
                    const opacity = (1 - dist / maxDist) * 0.08;
                    ctx.beginPath();
                    ctx.moveTo(this.particles[i].x, this.particles[i].y);
                    ctx.lineTo(this.particles[j].x, this.particles[j].y);
                    ctx.strokeStyle = `rgba(100, 150, 220, ${opacity})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }
    }

    update() {
        for (const p of this.particles) {
            p.x += p.speedX;
            p.y += p.speedY;

            // Wrap around
            if (p.x < -10) p.x = this.canvas.width + 10;
            if (p.x > this.canvas.width + 10) p.x = -10;
            if (p.y < -10) p.y = this.canvas.height + 10;
            if (p.y > this.canvas.height + 10) p.y = -10;
        }
    }

    animate() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.update();
        this.connectParticles();
        for (const p of this.particles) {
            this.drawParticle(p);
        }
        requestAnimationFrame(() => this.animate());
    }
}


// ============================================
// SPLASH SCREEN & PAGE TRANSITION
// ============================================
class SplashController {
    constructor() {
        this.splashScreen = document.getElementById('splash-screen');
        this.loginPage = document.getElementById('login-page');
        this.splashLogo = document.querySelector('.splash-logo-svg');
        this.splashDuration = 3500; // Total splash time in ms
        this.start();
    }

    start() {
        // Add glow effect after logo appears
        setTimeout(() => {
            if (this.splashLogo) {
                this.splashLogo.classList.add('glow-active');
            }
        }, 1800);

        // Start transition to login page
        setTimeout(() => {
            this.transitionToLogin();
        }, this.splashDuration);
    }

    transitionToLogin() {
        // Fade out splash
        this.splashScreen.classList.add('fade-out');

        // Show login page
        setTimeout(() => {
            this.loginPage.classList.add('visible');
            this.splashScreen.classList.add('hidden');
            // Trigger staggered animations
            this.animateLoginElements();
        }, 800);
    }

    animateLoginElements() {
        const elements = [
            { el: document.getElementById('header-logo'), delay: 100 },
            { el: document.getElementById('login-card'), delay: 250 },
            { el: document.getElementById('login-title'), delay: 450 },
            { el: document.getElementById('email-group'), delay: 550 },
            { el: document.getElementById('password-group'), delay: 650 },
            { el: document.getElementById('forgot-password-row'), delay: 750 },
            { el: document.getElementById('login-btn'), delay: 850 },
            { el: document.getElementById('divider'), delay: 950 },
            { el: document.getElementById('social-login'), delay: 1050 },
            { el: document.getElementById('signup-text'), delay: 1150 },
        ];

        elements.forEach(({ el, delay }) => {
            if (el) {
                setTimeout(() => {
                    el.classList.add('animate-in');
                }, delay);
            }
        });
    }
}


// ============================================
// FORM CONTROLLER
// ============================================
class FormController {
    constructor() {
        this.form = document.getElementById('login-form');
        this.emailInput = document.getElementById('email-input');
        this.passwordInput = document.getElementById('password-input');
        this.togglePasswordBtn = document.getElementById('toggle-password');
        this.eyeOffIcon = document.getElementById('eye-off-icon');
        this.eyeOnIcon = document.getElementById('eye-on-icon');
        this.loginBtn = document.getElementById('login-btn');
        this.isPasswordVisible = false;

        this.bindEvents();
    }

    bindEvents() {
        // Toggle password visibility
        this.togglePasswordBtn.addEventListener('click', () => {
            this.togglePassword();
        });

        // Form submission
        this.form.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSubmit();
        });

        // Input validation on blur
        this.emailInput.addEventListener('blur', () => {
            this.validateEmail();
        });

        this.emailInput.addEventListener('input', () => {
            this.clearError(this.emailInput);
        });

        this.passwordInput.addEventListener('input', () => {
            this.clearError(this.passwordInput);
        });

        // Add subtle scale animation on focus
        [this.emailInput, this.passwordInput].forEach(input => {
            input.addEventListener('focus', () => {
                input.parentElement.style.transform = 'scale(1.01)';
                input.parentElement.style.transition = 'transform 0.2s ease';
            });
            input.addEventListener('blur', () => {
                input.parentElement.style.transform = 'scale(1)';
            });
        });
    }

    togglePassword() {
        this.isPasswordVisible = !this.isPasswordVisible;
        
        if (this.isPasswordVisible) {
            this.passwordInput.type = 'text';
            this.eyeOffIcon.style.display = 'none';
            this.eyeOnIcon.style.display = 'block';
        } else {
            this.passwordInput.type = 'password';
            this.eyeOffIcon.style.display = 'block';
            this.eyeOnIcon.style.display = 'none';
        }

        // Micro animation on toggle
        this.togglePasswordBtn.style.transform = 'translateY(-50%) scale(0.8)';
        setTimeout(() => {
            this.togglePasswordBtn.style.transform = 'translateY(-50%) scale(1)';
        }, 150);
    }

    validateEmail() {
        const email = this.emailInput.value.trim();
        if (email && !this.isValidEmail(email)) {
            this.emailInput.classList.add('error');
            return false;
        }
        if (email) {
            this.emailInput.classList.add('success');
        }
        return true;
    }

    isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    clearError(input) {
        input.classList.remove('error', 'success');
    }

    async handleSubmit() {
        // Validate
        const email = this.emailInput.value.trim();
        const password = this.passwordInput.value;

        let hasError = false;

        if (!email) {
            this.emailInput.classList.add('error');
            hasError = true;
        } else if (!this.isValidEmail(email)) {
            this.emailInput.classList.add('error');
            hasError = true;
        }

        if (!password) {
            this.passwordInput.classList.add('error');
            hasError = true;
        }

        if (hasError) return;

        // Show loading state
        this.loginBtn.classList.add('loading');
        this.loginBtn.disabled = true;

        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                // Success state
                this.loginBtn.classList.remove('loading');
                const btnText = this.loginBtn.querySelector('.btn-text');
                btnText.textContent = '✓ Success';
                this.loginBtn.style.background = '#22c55e';
                showToast('Connexion réussie!', 'success');

                // Redirect to dashboard
                setTimeout(() => {
                    window.location.href = '/dashboard';
                }, 1000);
            } else {
                this.loginBtn.classList.remove('loading');
                this.loginBtn.disabled = false;
                showToast(data.message || 'Erreur de connexion', 'error');
                
                if (data.message && data.message.includes('mot de passe')) {
                    this.passwordInput.classList.add('error');
                }
            }
        } catch (err) {
            this.loginBtn.classList.remove('loading');
            this.loginBtn.disabled = false;
            showToast('Erreur de connexion au serveur', 'error');
            console.error('Login error:', err);
        }
    }
}


// ============================================
// SOCIAL BUTTONS & OAUTH SIMULATOR
// ============================================
class SocialButtons {
    constructor() {
        // Find buttons in both index and signup pages by classes if IDs are missing
        this.googleBtns = document.querySelectorAll('#google-login, .btn-google');
        this.appleBtns = document.querySelectorAll('#apple-login, .btn-apple');
        this.facebookBtns = document.querySelectorAll('#facebook-login, .btn-facebook');

        this.bindEvents();
    }

    bindEvents() {
        this.googleBtns.forEach(btn => btn.addEventListener('click', (e) => this.initiateSocialLogin(e, btn, 'google')));
        this.appleBtns.forEach(btn => btn.addEventListener('click', (e) => this.initiateSocialLogin(e, btn, 'apple')));
        this.facebookBtns.forEach(btn => btn.addEventListener('click', (e) => this.initiateSocialLogin(e, btn, 'facebook')));
    }

    rippleEffect(e, btn) {
        const ripple = document.createElement('span');
        ripple.style.cssText = `
            position: absolute;
            border-radius: 50%;
            background: rgba(255,255,255,0.4);
            width: 100px;
            height: 100px;
            transform: translate(-50%, -50%) scale(0);
            animation: rippleEffect 0.6s ease-out forwards;
            pointer-events: none;
        `;
        const rect = btn.getBoundingClientRect();
        ripple.style.left = (e.clientX - rect.left) + 'px';
        ripple.style.top = (e.clientY - rect.top) + 'px';
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    }

    initiateSocialLogin(e, btn, provider) {
        if(e) this.rippleEffect(e, btn);
        this.showAccountChooser(provider, btn);
    }

    showAccountChooser(provider, btn) {
        // Define theme colors for providers
        const themes = {
            google: { color: '#4285F4', name: 'Google' },
            apple: { color: '#000000', name: 'Apple' },
            facebook: { color: '#1877f2', name: 'Facebook' }
        };
        const theme = themes[provider];

        // Create overlay
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0; left: 0; right: 0; bottom: 0;
            background: rgba(0, 0, 0, 0.5);
            backdrop-filter: blur(4px);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            transition: opacity 0.3s ease;
            font-family: 'Inter', sans-serif;
        `;

        // Create modal
        const modal = document.createElement('div');
        modal.style.cssText = `
            background: white;
            width: 90%;
            max-width: 400px;
            border-radius: 24px;
            overflow: hidden;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            transform: scale(0.9);
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        `;

        const header = document.createElement('div');
        header.style.cssText = `
            background: ${theme.color};
            color: white;
            padding: 24px;
            text-align: center;
        `;
        header.innerHTML = `
            <h3 style="margin:0; font-size: 1.2rem; font-weight: 600;">Sign in with ${theme.name}</h3>
            <p style="margin: 8px 0 0; opacity: 0.9; font-size: 0.9rem;">Choose an account to continue to SafeTrip</p>
        `;

        const accountList = document.createElement('div');
        accountList.style.cssText = `padding: 16px 0;`;

        // Mock accounts
        const accounts = [
            { name: 'Alexandre Dubois', email: `alexandre.dubois@${provider}.com` },
            { name: 'Marie Laurent', email: `marie.laurent@${provider}.com` }
        ];

        accounts.forEach(acc => {
            const item = document.createElement('div');
            const initials = acc.name.split(' ').map(n=>n[0]).join('');
            
            item.style.cssText = `
                display: flex;
                align-items: center;
                padding: 16px 24px;
                cursor: pointer;
                transition: background 0.2s;
                border-bottom: 1px solid #f3f4f6;
            `;
            item.innerHTML = `
                <div style="width: 40px; height: 40px; border-radius: 50%; background: ${theme.color}; color: white; display: flex; align-items: center; justify-content: center; font-weight: 600; margin-right: 16px; flex-shrink: 0;">
                    ${initials}
                </div>
                <div style="flex: 1; overflow: hidden;">
                    <div style="font-weight: 600; color: #1f2937; margin-bottom: 2px;">${acc.name}</div>
                    <div style="font-size: 0.85rem; color: #6b7280; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${acc.email}</div>
                </div>
            `;
            
            item.onmouseover = () => item.style.background = '#f9fafb';
            item.onmouseout = () => item.style.background = 'transparent';
            
            item.onclick = () => {
                this.closeChooser(overlay);
                this.processSocialLogin(provider, acc.email, acc.name, btn);
            };
            
            accountList.appendChild(item);
        });

        // Add custom account option
        const customItem = document.createElement('div');
        customItem.style.cssText = `
            display: flex;
            align-items: center;
            padding: 16px 24px;
            cursor: pointer;
            transition: background 0.2s;
        `;
        customItem.innerHTML = `
            <div style="width: 40px; height: 40px; border-radius: 50%; background: #f3f4f6; color: #4b5563; display: flex; align-items: center; justify-content: center; margin-right: 16px;">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            </div>
            <div style="font-weight: 500; color: #374151;">Use another account</div>
        `;
        customItem.onmouseover = () => customItem.style.background = '#f9fafb';
        customItem.onmouseout = () => customItem.style.background = 'transparent';
        
        customItem.onclick = () => {
            const customEmail = prompt(`Entrez votre email ${theme.name}:`, `demo@${provider}.com`);
            if (customEmail && customEmail.trim()) {
                this.closeChooser(overlay);
                const name = customEmail.split('@')[0];
                this.processSocialLogin(provider, customEmail, name, btn);
            }
        };
        accountList.appendChild(customItem);

        const footer = document.createElement('div');
        footer.style.cssText = `
            padding: 16px 24px;
            background: #f9fafb;
            text-align: right;
            border-top: 1px solid #e5e7eb;
        `;
        const cancelBtn = document.createElement('button');
        cancelBtn.style.cssText = `
            background: none; border: none; color: #6b7280; font-weight: 600; cursor: pointer; padding: 8px 16px; border-radius: 8px; transition: background 0.2s; font-family: inherit;
        `;
        cancelBtn.textContent = 'Cancel';
        cancelBtn.onmouseover = () => cancelBtn.style.background = '#e5e7eb';
        cancelBtn.onmouseout = () => cancelBtn.style.background = 'transparent';
        cancelBtn.onclick = () => this.closeChooser(overlay);
        footer.appendChild(cancelBtn);

        modal.appendChild(header);
        modal.appendChild(accountList);
        modal.appendChild(footer);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);

        // Animate in
        requestAnimationFrame(() => {
            overlay.style.opacity = '1';
            modal.style.transform = 'scale(1)';
        });
    }

    closeChooser(overlay) {
        overlay.style.opacity = '0';
        overlay.firstChild.style.transform = 'scale(0.9)';
        setTimeout(() => overlay.remove(), 300);
    }

    async processSocialLogin(provider, email, fullName, btn) {
        if(btn) {
            btn.style.transform = 'scale(0.9)';
            btn.disabled = true;
        }

        try {
            const response = await fetch('/api/auth/social-login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider, email, fullName })
            });

            const data = await response.json();

            if (data.success) {
                if(typeof showToast === 'function') showToast(data.message, 'success');
                setTimeout(() => {
                    window.location.href = '/dashboard';
                }, 1000);
            } else {
                if(typeof showToast === 'function') showToast(data.message || 'Erreur', 'error');
            }
        } catch (err) {
            if(typeof showToast === 'function') showToast('Erreur de connexion', 'error');
        } finally {
            if(btn) {
                btn.style.transform = '';
                btn.disabled = false;
            }
        }
    }
}



// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existing = document.querySelectorAll('.toast-notification');
    existing.forEach(t => t.remove());

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    
    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ',
        warning: '⚠'
    };

    const colors = {
        success: 'linear-gradient(135deg, #22c55e, #16a34a)',
        error: 'linear-gradient(135deg, #ef4444, #dc2626)',
        info: 'linear-gradient(135deg, #3b82f6, #2563eb)',
        warning: 'linear-gradient(135deg, #f59e0b, #d97706)'
    };

    toast.style.cssText = `
        position: fixed;
        top: 24px;
        right: 24px;
        background: ${colors[type]};
        color: white;
        padding: 14px 24px 14px 18px;
        border-radius: 12px;
        font-family: 'Inter', sans-serif;
        font-size: 0.9rem;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 8px 30px rgba(0,0,0,0.2);
        z-index: 10000;
        transform: translateX(120%);
        transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
        max-width: 380px;
    `;

    toast.innerHTML = `
        <span style="width:28px;height:28px;background:rgba(255,255,255,0.25);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">${icons[type]}</span>
        <span>${message}</span>
    `;

    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
        toast.style.transform = 'translateX(0)';
    });

    // Auto dismiss
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => toast.remove(), 400);
    }, 3500);
}


// ============================================
// ADD RIPPLE ANIMATION CSS DYNAMICALLY
// ============================================
function addDynamicStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes rippleEffect {
            0% { transform: translate(-50%, -50%) scale(0); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(2); opacity: 0; }
        }
    `;
    document.head.appendChild(style);
}


// ============================================
// AUTH CHECK - Redirect if already logged in
// ============================================
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/check');
        const data = await response.json();
        if (data.authenticated) {
            window.location.href = '/dashboard';
        }
    } catch (err) {
        // Server not available, continue with login page
    }
}


// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    addDynamicStyles();

    // Check if already authenticated
    checkAuth();

    // Initialize particle system
    const canvas = document.getElementById('particles-canvas');
    if (canvas) {
        new ParticleSystem(canvas);
    }

    // Initialize splash screen controller
    new SplashController();

    // Initialize form controller
    new FormController();

    // Initialize social buttons
    new SocialButtons();
});

