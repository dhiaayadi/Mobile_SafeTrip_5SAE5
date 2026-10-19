-- =====================================================
-- Migration HomeCare - Module 5 : Paiement Escrow Stripe
-- =====================================================

-- 1. Ajout de l'état 'failed' (ECHOUE) au type enum payment_status s'il n'existe pas
DO $$ BEGIN
  ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'failed';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Ajout des colonnes Stripe sur la table payments
ALTER TABLE payments ADD COLUMN IF NOT EXISTS stripe_payment_intent_id VARCHAR(255) UNIQUE;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS carte_marque VARCHAR(50);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS last4 VARCHAR(4);

-- 3. Contrainte unitaire : un seul paiement actif ('pending' ou 'held') par réservation
CREATE UNIQUE INDEX IF NOT EXISTS idx_payments_active_booking 
ON payments(booking_id) 
WHERE status IN ('pending', 'held');

-- 4. Création de la table stripe_event pour l'idempotence des Webhooks Stripe
CREATE TABLE IF NOT EXISTS stripe_event (
  event_id VARCHAR(255) PRIMARY KEY,
  type VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Création de la table transactions pour l'historique comptable et escrow
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID REFERENCES payments(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL, -- 'PAIEMENT', 'VERSEMENT', 'COMMISSION', 'REMBOURSEMENT'
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_payment ON transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_transactions_booking ON transactions(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_stripe_intent ON payments(stripe_payment_intent_id);

-- 6. Création d'une vue de compatibilité si requise par du code legacy (paiement -> payments)
CREATE OR REPLACE VIEW paiement AS SELECT * FROM payments;

-- 7. Insertion de la réservation de test HC-2026-8942 si elle n'existe pas déjà
DO $$
DECLARE
  v_client_id UUID;
  v_provider_id UUID;
BEGIN
  SELECT id INTO v_client_id FROM users WHERE role = 'client' LIMIT 1;
  SELECT id INTO v_provider_id FROM users WHERE role = 'prestataire' LIMIT 1;

  IF NOT EXISTS (SELECT 1 FROM bookings WHERE reference_number = 'HC-2026-8942') THEN
    INSERT INTO bookings (
      id, reference_number, client_id, provider_id,
      service_category, service_icon, description, urgency,
      scheduled_date, scheduled_time, address, notes,
      base_price, urgency_fee, platform_fee, discount, total,
      status, duration_hours, created_at, updated_at
    ) VALUES (
      'e2a4a71b-3ef5-4673-98ce-21e3c88c7f01',
      'HC-2026-8942',
      v_client_id,
      v_provider_id,
      'Plomberie & Chauffage',
      '🔧',
      'Réparation fuite eau et contrôle tuyauterie',
      'urgent'::urgency_level,
      CURRENT_DATE,
      '14:00 - 16:00',
      '15 Rue de Rivoli, 75001 Paris',
      'Paiement sécurisé par séquestre',
      85.00,
      0.00,
      0.00,
      0.00,
      102.00, -- 85.00 HT + 17.00 TVA (20%)
      'confirmed'::booking_status,
      2.0,
      NOW(),
      NOW()
    );
  END IF;
END $$;
