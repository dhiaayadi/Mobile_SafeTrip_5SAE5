-- =====================================================
-- Migration : Module 5 – Stripe Escrow + Transactions
-- À exécuter une seule fois sur la base homecare_db existante.
-- =====================================================

-- 1. Ajouter 'failed' au type payment_status s'il manque
DO $$ BEGIN
  ALTER TYPE payment_status ADD VALUE IF NOT EXISTS 'failed';
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- 2. Ajouter les colonnes Stripe manquantes dans la table payments
ALTER TABLE payments ADD COLUMN IF NOT EXISTS stripe_payment_intent_id VARCHAR(255);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS carte_marque VARCHAR(50);
ALTER TABLE payments ADD COLUMN IF NOT EXISTS last4 VARCHAR(4);

-- 3. Créer la table transactions (traçabilité comptable)
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  payment_id UUID REFERENCES payments(id) ON DELETE SET NULL,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  type VARCHAR(50) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Créer la table stripe_event (idempotence des webhooks)
CREATE TABLE IF NOT EXISTS stripe_event (
  event_id VARCHAR(255) PRIMARY KEY,
  type VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Index de performance
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_stripe_intent ON payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_transactions_payment ON transactions(payment_id);
CREATE INDEX IF NOT EXISTS idx_transactions_booking ON transactions(booking_id);
