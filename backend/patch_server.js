const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// 1. Ensure CORS works seamlessly with credentials and Flutter web
s = s.replace(
  "app.use(cors({ origin: '*', credentials: true }));",
  `app.use(cors({
    origin: (origin, callback) => callback(null, true),
    credentials: true
}));`
);

// 2. Replace /api/sos/alert route with the clean logic:
// - Email ONLY sent when a message is entered/created
// - If message entered, sent ONLY to the primary contact
const oldAlertRouteRegex = /app\.post\('\/api\/sos\/alert'[\s\S]*?\n\}\);\n\n\/\/ Resolve an SOS alert/;

const newAlertRoute = `app.post('/api/sos/alert', requireAuth, async (req, res) => {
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
            console.log(\`ℹ️ Alerte SOS enregistrée pour user \${req.user.id} - Aucun email envoyé (aucun message rédigé).\`);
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
                    mapsLink = \`https://maps.google.com/?q=\${latitude},\${longitude}\`;
                    coordText = \`\${parseFloat(latitude).toFixed(6)}, \${parseFloat(longitude).toFixed(6)}\`;
                }

                const emailHtml = \`
                <!DOCTYPE html>
                <html>
                <head><meta charset="utf-8"></head>
                <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
                  <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                    <div style="background: #1E60F8; padding: 30px; text-align: center;">
                      <h1 style="color: white; margin: 0; font-size: 28px;">✉️ MESSAGE D'URGENCE</h1>
                      <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">\${userName} vous a envoyé un message urgent</p>
                    </div>
                    <div style="padding: 30px;">
                      <p style="font-size: 16px; color: #333;">Bonjour <strong>\${primaryContact.name}</strong>,</p>
                      <p style="font-size: 16px; color: #333;"><strong>\${userName}</strong> vous a adressé un message d'urgence via SafeTrip :</p>
                      
                      <div style="background: #EFF6FF; border-left: 4px solid #1E60F8; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #1E60F8; margin: 0 0 10px;">💬 Message :</h3>
                        <p style="margin: 0; color: #0F172A; font-size: 17px; font-weight: bold;">« \${message.trim()} »</p>
                      </div>

                      <div style="background: #FEF2F2; border-left: 4px solid #EF4444; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #DC2626; margin: 0 0 10px;">📍 Position GPS au moment de l'envoi</h3>
                        <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>\${coordText}</strong></p>
                        \${mapsLink ? \`<p style="margin: 10px 0 0;"><a href="\${mapsLink}" style="background: #EF4444; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">📍 Ouvrir dans Google Maps</a></p>\` : ''}
                        <p style="margin: 15px 0 0; color: #555;">Heure : <strong>\${new Date().toLocaleString('fr-FR')}</strong></p>
                      </div>

                      <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #16A34A; margin: 0 0 10px;">📡 Suivi en direct</h3>
                        <p style="margin: 0; color: #555;">Suivez la position en direct de \${userName} :</p>
                        <p style="margin: 10px 0 0;"><a href="http://localhost:3000/track/\${alert.id}" style="background: #22C55E; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">📡 Suivre en temps réel</a></p>
                      </div>

                      <div style="border-top: 1px solid #eee; margin-top: 20px; padding-top: 20px; color: #888; font-size: 14px;">
                        <p>— L'équipe SafeTrip 🛡️</p>
                      </div>
                    </div>
                  </div>
                </body>
                </html>\`;

                const result = await sendEmail({
                    to: contactEmail,
                    toName: primaryContact.name,
                    subject: \`✉️ Message d'urgence de \${userName}\`,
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
                ? \`Message d'urgence envoyé par email à \${primaryContact?.name} (\${primaryContact?.email})\`
                : 'Alerte enregistrée'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Resolve an SOS alert`;

if (oldAlertRouteRegex.test(s)) {
    s = s.replace(oldAlertRouteRegex, newAlertRoute);
    console.log('Replaced /api/sos/alert successfully');
} else {
    console.log('Regex did not match /api/sos/alert');
}

// 3. Replace /api/location/share route with clean sharing logic:
// - Triggered on "Partager" click
// - Sends live tracking link email to the selected contact (or primary contact)
const oldShareRouteRegex = /app\.post\('\/api\/location\/share'[\s\S]*?\n\}\);\n\n\/\/ Stop location sharing/;

const newShareRoute = `app.post('/api/location/share', requireAuth, async (req, res) => {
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
            return res.status(400).json({ success: false, message: 'Aucun contact d\\'urgence trouvé pour le partage.' });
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

        const trackingUrl = \`http://localhost:\${PORT}/track/\${sharing.share_token || sharing.id}\`;
        const user = await db.findUserById(req.user.id);
        const userName = user ? user.full_name : (req.user.fullName || 'Utilisateur SafeTrip');

        let emailSent = false;
        let emailPreview = null;
        const contactEmail = contact.email;
        const coordText = (currentLat && currentLng) ? \`\${parseFloat(currentLat).toFixed(6)}, \${parseFloat(currentLng).toFixed(6)}\` : 'Position en cours d\\'acquisition';
        const mapsLink = (currentLat && currentLng) ? \`https://maps.google.com/?q=\${currentLat},\${currentLng}\` : '';

        if (contactEmail && contactEmail.includes('@') && !contactEmail.endsWith('@safetrip.com')) {
            const emailHtml = \`
            <!DOCTYPE html>
            <html>
            <head><meta charset="utf-8"></head>
            <body style="font-family: Arial, sans-serif; background: #f5f5f5; padding: 20px;">
              <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
                <div style="background: #22C55E; padding: 30px; text-align: center;">
                  <h1 style="color: white; margin: 0; font-size: 28px;">📡 Partage de position en direct</h1>
                  <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0; font-size: 16px;">\${userName} partage sa position en temps réel avec vous</p>
                </div>
                <div style="padding: 30px;">
                  <p style="font-size: 16px; color: #333;">Bonjour <strong>\${contact.name}</strong>,</p>
                  <p style="font-size: 16px; color: #333;"><strong>\${userName}</strong> a activé le partage de position avec vous via SafeTrip :</p>
                  <div style="background: #F0FDF4; border-left: 4px solid #22C55E; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #16A34A; margin: 0 0 10px;">📍 Position actuelle</h3>
                    <p style="margin: 5px 0; color: #555;">Coordonnées : <strong>\${coordText}</strong></p>
                    \${mapsLink ? \`<p style="margin: 10px 0;"><a href="\${mapsLink}" style="background: #3B82F6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">🗺️ Voir sur Google Maps</a></p>\` : ''}
                    <p style="margin: 15px 0 0;"><a href="\${trackingUrl}" style="background: #22C55E; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px; display: inline-block;">📡 Suivre en direct en temps réel</a></p>
                    <p style="margin: 12px 0 0; color: #888; font-size: 13px;">La carte se met à jour automatiquement toutes les 10 secondes</p>
                  </div>
                  <div style="border-top: 1px solid #eee; margin-top: 20px; padding-top: 20px; color: #888; font-size: 14px;">
                    <p>— L'équipe SafeTrip 🛡️</p>
                  </div>
                </div>
              </div>
            </body>
            </html>\`;

            const result = await sendEmail({
                to: contactEmail,
                toName: contact.name,
                subject: \`📡 \${userName} partage sa position avec vous\`,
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
                ? \`Position partagée avec succès par email avec \${contact.name} (\${contact.email})\` 
                : 'Partage de position activé'
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
});

// Stop location sharing`;

if (oldShareRouteRegex.test(s)) {
    s = s.replace(oldShareRouteRegex, newShareRoute);
    console.log('Replaced /api/location/share successfully');
} else {
    console.log('Regex did not match /api/location/share');
}

fs.writeFileSync('server.js', s, 'utf8');
console.log('Saved server.js successfully');
