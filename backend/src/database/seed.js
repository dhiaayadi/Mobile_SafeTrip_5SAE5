/**
 * HomeCare Database Seed Script
 * Populates the database with initial data for testing
 */
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'homecare_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'root',
});

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    console.log('🌱 Seeding database...');

    const passwordHash = await bcrypt.hash('password123', 10);

    // ── 1. CREATE USERS ──
    const clientId = uuidv4();
    const providerId = uuidv4();
    const provider2Id = uuidv4();
    const adminId = uuidv4();

    // Client user
    await client.query(`
      INSERT INTO users (id, first_name, last_name, email, phone, password_hash, role, is_verified, address_city, address_street)
      VALUES ($1, 'Thomas', 'Dubois', 'client@homecare.com', '+216 50 123 456', $2, 'client', true, 'Tunis', '15 Rue de la Liberté')
      ON CONFLICT (email) DO NOTHING
    `, [clientId, passwordHash]);

    // Provider user
    await client.query(`
      INSERT INTO users (id, first_name, last_name, email, phone, password_hash, role, is_verified, address_city)
      VALUES ($1, 'Marc', 'Lefebvre', 'pro@homecare.com', '+216 55 987 654', $2, 'prestataire', true, 'Tunis')
      ON CONFLICT (email) DO NOTHING
    `, [providerId, passwordHash]);

    // Provider 2
    await client.query(`
      INSERT INTO users (id, first_name, last_name, email, phone, password_hash, role, is_verified, address_city)
      VALUES ($1, 'Sophie', 'Martin', 'provider2@homecare.com', '+216 50 555 111', $2, 'prestataire', true, 'Sfax')
      ON CONFLICT (email) DO NOTHING
    `, [provider2Id, passwordHash]);

    // Admin user
    await client.query(`
      INSERT INTO users (id, first_name, last_name, email, phone, password_hash, role, is_verified)
      VALUES ($1, 'Admin', 'HomeCare', 'admin@homecare.com', '+216 70 000 001', $2, 'admin', true)
      ON CONFLICT (email) DO NOTHING
    `, [adminId, passwordHash]);

    console.log('  ✅ Users created');

    // ── 2. CREATE PROVIDER PROFILES ──
    await client.query(`
      INSERT INTO providers (id, business_name, title, bio, specialty, specialties, hourly_rate, rating, reviews_count, trust_score, response_time, completed_jobs, status, badges, latitude, longitude, location_address, location_city, working_hours)
      VALUES ($1, 'Marc Plomberie', 'Plombier Professionnel', 'Plombier certifié avec plus de 10 ans d''expérience.', 'Plomberie', ARRAY['Plomberie', 'Chauffage', 'Sanitaire'], 45.00, 4.8, 127, 92.5, '~30 min', 245, 'verified', ARRAY['Vérifié', 'Top Prestataire', 'Réponse Rapide'], 36.8065, 10.1815, '23 Avenue Habib Bourguiba', 'Tunis',
      '{"lundi": {"start": "08:00", "end": "18:00", "active": true}, "mardi": {"start": "08:00", "end": "18:00", "active": true}, "mercredi": {"start": "08:00", "end": "18:00", "active": true}, "jeudi": {"start": "08:00", "end": "18:00", "active": true}, "vendredi": {"start": "08:00", "end": "16:00", "active": true}, "samedi": {"start": "09:00", "end": "13:00", "active": true}, "dimanche": {"start": "", "end": "", "active": false}}')
      ON CONFLICT (id) DO NOTHING
    `, [providerId]);

    await client.query(`
      INSERT INTO providers (id, business_name, title, bio, specialty, specialties, hourly_rate, rating, reviews_count, trust_score, response_time, completed_jobs, status, badges, latitude, longitude, location_address, location_city)
      VALUES ($1, 'Sophie Électricité', 'Électricienne Certifiée', 'Spécialiste en installations électriques résidentielles et commerciales.', 'Électricité', ARRAY['Électricité', 'Domotique'], 55.00, 4.6, 89, 88.0, '~45 min', 178, 'verified', ARRAY['Vérifié', 'Certifié'], 34.7406, 10.7603, '10 Rue Mongi Slim', 'Sfax')
      ON CONFLICT (id) DO NOTHING
    `, [provider2Id]);

    console.log('  ✅ Provider profiles created');

    // ── 3. CREATE PROVIDER DOCUMENTS ──
    await client.query(`
      INSERT INTO provider_documents (provider_id, type, name, title, status, notes)
      VALUES
        ($1, 'identity', 'carte_identite.pdf', 'Carte d''identité nationale', 'approved', 'Document vérifié'),
        ($1, 'insurance', 'assurance_pro.pdf', 'Assurance responsabilité civile', 'approved', 'Couverture valide'),
        ($1, 'diploma', 'diplome_plomberie.pdf', 'Diplôme de Plomberie', 'approved', 'CAP validé'),
        ($1, 'certification', 'certification_gaz.pdf', 'Certification Gaz', 'pending', NULL)
    `, [providerId]);

    await client.query(`
      INSERT INTO provider_documents (provider_id, type, name, title, status)
      VALUES
        ($1, 'identity', 'cni_sophie.pdf', 'CNI', 'approved'),
        ($1, 'diploma', 'diplome_elec.pdf', 'Diplôme Électricité', 'approved'),
        ($1, 'insurance', 'assurance_sophie.pdf', 'Assurance RC Pro', 'pending')
    `, [provider2Id]);

    console.log('  ✅ Provider documents created');

    // ── 4. SERVICE CATEGORIES ──
    const categories = [
      ['Plomberie', '🔧', 'Réparation de fuites, installation sanitaire, débouchage', 'À partir de 30 DT'],
      ['Électricité', '⚡', 'Installation, dépannage, mise aux normes électriques', 'À partir de 40 DT'],
      ['Climatisation', '❄️', 'Installation, entretien et réparation de climatiseurs', 'À partir de 50 DT'],
      ['Ménage', '🧹', 'Nettoyage résidentiel et commercial', 'À partir de 25 DT'],
      ['Peinture', '🎨', 'Peinture intérieure et extérieure, décoration murale', 'À partir de 35 DT'],
      ['Serrurerie', '🔑', 'Ouverture de porte, changement de serrure, sécurisation', 'À partir de 45 DT'],
      ['Jardinage', '🌿', 'Entretien de jardins, taille, plantation', 'À partir de 20 DT'],
      ['Déménagement', '📦', 'Déménagement complet, transport de meubles', 'À partir de 100 DT'],
    ];

    for (const [name, icon, desc, price] of categories) {
      await client.query(`
        INSERT INTO service_categories (name, icon, description, price_start)
        VALUES ($1, $2, $3, $4)
      `, [name, icon, desc, price]);
    }

    console.log('  ✅ Service categories created');

    // ── 5. BOOKINGS ──
    const bookingId1 = uuidv4();
    const bookingId2 = uuidv4();
    const bookingId3 = uuidv4();

    await client.query(`
      INSERT INTO bookings (id, reference_number, client_id, provider_id, service_category, service_icon, description, urgency, scheduled_date, scheduled_time, address, status, base_price, urgency_fee, platform_fee, discount, total, duration_hours, eta_minutes)
      VALUES
        ($1, 'HC-2026-8942', $4, $5, 'Plomberie', '🔧', 'Fuite d''eau dans la cuisine sous l''évier', 'high', '2026-10-18', '10:00', '15 Rue de la Liberté, Tunis', 'confirmed', 80.00, 15.00, 9.50, 0, 104.50, 2, 30),
        ($2, 'HC-2026-8943', $4, $5, 'Plomberie', '🔧', 'Installation d''un nouveau robinet salle de bain', 'normal', '2026-10-20', '14:00', '15 Rue de la Liberté, Tunis', 'pending', 60.00, 0, 6.00, 0, 66.00, 1.5, NULL),
        ($3, 'HC-2026-8944', $4, $6, 'Électricité', '⚡', 'Prise électrique ne fonctionne plus dans le salon', 'medium', '2026-10-22', '09:00', '15 Rue de la Liberté, Tunis', 'pending', 55.00, 5.00, 6.00, 0, 66.00, 1, NULL)
    `, [bookingId1, bookingId2, bookingId3, clientId, providerId, provider2Id]);

    // Booking timeline for booking 1
    await client.query(`
      INSERT INTO booking_timeline (booking_id, status, title, description, completed, is_current, timestamp)
      VALUES
        ($1, 'pending', 'Demande envoyée', 'Votre demande a été soumise avec succès', true, false, NOW() - INTERVAL '2 days'),
        ($1, 'confirmed', 'Réservation confirmée', 'Le prestataire a accepté votre demande', true, true, NOW() - INTERVAL '1 day'),
        ($1, 'provider_en_route', 'En route', 'Le prestataire est en chemin', false, false, NULL),
        ($1, 'provider_arrived', 'Arrivé', 'Le prestataire est sur place', false, false, NULL),
        ($1, 'in_progress', 'En cours', 'L''intervention est en cours', false, false, NULL),
        ($1, 'completed', 'Terminée', 'L''intervention est terminée', false, false, NULL)
    `, [bookingId1]);

    console.log('  ✅ Bookings created');

    // ── 6. PAYMENTS ──
    await client.query(`
      INSERT INTO payments (booking_id, amount, commission, provider_amount, status, method)
      VALUES ($1, 104.50, 9.50, 95.00, 'held', 'card')
    `, [bookingId1]);

    console.log('  ✅ Payments created');

    // ── 7. REVIEWS ──
    await client.query(`
      INSERT INTO reviews (booking_id, client_id, provider_id, rating, comment, service_category, created_at)
      VALUES
        (NULL, $1, $2, 5, 'Excellent travail ! Marc est arrivé à l''heure et a résolu le problème rapidement. Très professionnel.', 'Plomberie', NOW() - INTERVAL '30 days'),
        (NULL, $1, $2, 4, 'Bon service, travail propre. Un peu de retard mais résultat impeccable.', 'Plomberie', NOW() - INTERVAL '15 days'),
        (NULL, $1, $3, 5, 'Sophie est très compétente. Installation parfaite et conseils utiles pour la sécurité.', 'Électricité', NOW() - INTERVAL '10 days')
    `, [clientId, providerId, provider2Id]);

    console.log('  ✅ Reviews created');

    // ── 8. DISPUTES / RECLAMATIONS ──
    await client.query(`
      INSERT INTO disputes (booking_ref, service_title, reporter_id, reporter_name, reporter_role, accused_id, accused_name, accused_role, reason, description, category, status, amount, disputed_amount, created_at)
      VALUES
        ('HC-2026-8900', 'Réparation Plomberie', $1, 'Thomas Dubois', 'client', $2, 'Marc Lefebvre', 'prestataire', 'Travail incomplet', 'Le prestataire n''a pas terminé la réparation de la fuite. L''eau continue de couler après son intervention.', 'Qualité du service', 'open', 80.00, 80.00, NOW() - INTERVAL '3 days'),
        ('HC-2026-8850', 'Installation Électrique', $1, 'Thomas Dubois', 'client', $3, 'Sophie Martin', 'prestataire', 'Surfacturation', 'Le prix final est nettement supérieur à l''estimation initiale sans justification valable.', 'Facturation', 'investigating', 120.00, 45.00, NOW() - INTERVAL '7 days')
    `, [clientId, providerId, provider2Id]);

    console.log('  ✅ Disputes created');

    // ── 9. NOTIFICATIONS ──
    await client.query(`
      INSERT INTO notifications (user_id, title, message, type, is_read, link, icon)
      VALUES
        ($1, 'Réservation confirmée', 'Votre réservation HC-2026-8942 a été confirmée par Marc Lefebvre', 'booking', false, '/bookings/${bookingId1}', '📋'),
        ($1, 'Paiement effectué', 'Le paiement de 104.50 DT a été bloqué avec succès', 'payment', false, '/payment/${bookingId1}', '💳'),
        ($1, 'Nouvel avis reçu', 'Marc Lefebvre vous remercie pour votre avis', 'review', true, '/reviews', '⭐'),
        ($2, 'Nouvelle demande', 'Vous avez reçu une nouvelle demande de service en Plomberie', 'booking', false, '/provider/dashboard', '🔔'),
        ($2, 'Paiement reçu', 'Un paiement de 95.00 DT sera libéré après validation', 'payment', true, '/provider/earnings', '💰'),
        ($3, 'Bienvenue !', 'Bienvenue sur HomeCare ! Complétez votre profil pour commencer.', 'system', false, '/profile', '🏠')
    `, [clientId, providerId, adminId]);

    console.log('  ✅ Notifications created');

    // ── 10. AUDIT LOG ──
    await client.query(`
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
      VALUES
        ($1, 'user.register', 'user', $1, '{"method": "email"}'),
        ($2, 'user.register', 'user', $2, '{"method": "email"}'),
        ($3, 'user.register', 'user', $3, '{"method": "email"}'),
        ($3, 'provider.verify', 'provider', $2, '{"status": "verified"}')
    `, [clientId, providerId, adminId]);

    console.log('  ✅ Audit logs created');

    await client.query('COMMIT');

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📧 Test accounts:');
    console.log('  Client:      client@homecare.com / password123');
    console.log('  Prestataire: pro@homecare.com / password123');
    console.log('  Provider 2:  provider2@homecare.com / password123');
    console.log('  Admin:       admin@homecare.com / password123');

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Seed error:', error.message);
    throw error;
  } finally {
    client.release();
    await pool.end();
    process.exit(0);
  }
}

seed();
