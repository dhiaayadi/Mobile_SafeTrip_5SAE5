-- Migration Reviews & Avis HomeCare
-- Table reviews enrichie pour supporter les sous-notes, la recommandation et l'unicité par réservation

-- 1. Ajout des colonnes de sous-critères (1 à 5) et recommandation
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS punctuality_rating INTEGER CHECK (punctuality_rating >= 1 AND punctuality_rating <= 5);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS friendliness_rating INTEGER CHECK (friendliness_rating >= 1 AND friendliness_rating <= 5);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS recommend BOOLEAN DEFAULT true;

-- 2. Contrainte d'unicité : un seul avis par réservation
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'unique_booking_review'
    ) THEN
        ALTER TABLE reviews ADD CONSTRAINT unique_booking_review UNIQUE (booking_id);
    END IF;
END $$;

-- 3. Table des photos d'avis (avis_photo)
CREATE TABLE IF NOT EXISTS review_photos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_id UUID NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    photo_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Vues de compatibilité (avis et avis_photo)
CREATE OR REPLACE VIEW avis AS
    SELECT 
        id, 
        booking_id AS reservation_id, 
        client_id, 
        provider_id, 
        rating AS note_globale,
        punctuality_rating AS ponctualite, 
        quality_rating AS qualite, 
        friendliness_rating AS amabilite,
        comment AS commentaire, 
        recommend AS recommande, 
        created_at
    FROM reviews;

CREATE OR REPLACE VIEW avis_photo AS
    SELECT 
        id, 
        review_id AS avis_id, 
        photo_url, 
        created_at
    FROM review_photos;
