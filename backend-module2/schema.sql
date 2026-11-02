-- ===================================================================
-- SafeTrip Module 2 - Exploration & Assistance
-- Schéma de base de données PostgreSQL
-- ===================================================================

-- 1. Table des Lieux (Places)
CREATE TABLE IF NOT EXISTS places (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- hotel, restaurant, pharmacie, hopital, commissariat, site_touristique, commerce
    address VARCHAR(500) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    rating DOUBLE PRECISION DEFAULT 5.0,
    reviews_count INTEGER DEFAULT 0,
    phone_number VARCHAR(50),
    opening_hours VARCHAR(255),
    description TEXT,
    image_url VARCHAR(500),
    is_open BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index pour optimiser les recherches par catégorie et par nom
CREATE INDEX IF NOT EXISTS idx_places_type ON places(type);
CREATE INDEX IF NOT EXISTS idx_places_name ON places(name);

-- 2. Table des Avis & Retours de Sécurité (Reviews)
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    place_id INTEGER NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    author_name VARCHAR(100) NOT NULL,
    rating DOUBLE PRECISION NOT NULL,
    safety_level VARCHAR(50) NOT NULL DEFAULT 'tres_sur', -- 'tres_sur', 'modere', 'vigilance_nuit'
    visit_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    comment TEXT,
    recommends BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_place_id ON reviews(place_id);

-- ===================================================================
-- Insertion des 19 lieux RÉELS en Tunisie avec coordonnées GPS exactes
-- ===================================================================
INSERT INTO places (id, name, type, address, latitude, longitude, rating, reviews_count, phone_number, opening_hours, description, is_open)
VALUES
(1, 'The Residence Tunis', 'hotel', 'Les Côtes de Carthage, La Marsa, Tunis', 36.8778, 10.3242, 4.8, 1240, '+216 71 910 101', '24h/24 – 7j/7', 'Hôtel 5 étoiles de luxe au bord de la mer à La Marsa. Piscines, spa, restaurants gastronomiques et vue imprenable sur la Méditerranée.', TRUE),
(2, 'Hôtel Africa Tunis', 'hotel', 'Avenue Habib Bourguiba, Tunis Centre', 36.7992, 10.1808, 4.3, 876, '+216 71 347 477', '24h/24 – 7j/7', 'Hôtel emblématique sur l''avenue Habib Bourguiba, en plein centre de Tunis. Vue panoramique depuis les chambres supérieures, restaurant rooftop.', TRUE),
(3, 'Laico Tunis', 'hotel', 'Avenue de la Ligue Arabe, Tunis', 36.8120, 10.1728, 4.5, 654, '+216 71 788 100', '24h/24 – 7j/7', 'Hôtel 5 étoiles au coeur de Tunis avec piscine extérieure, centre d''affaires et plusieurs restaurants. Idéal pour voyageurs d''affaires et touristes.', TRUE),
(4, 'Restaurant Dar El Jeld', 'restaurant', '5-10 Rue Dar El Jeld, Médina de Tunis', 36.7978, 10.1685, 4.9, 980, '+216 71 560 916', '12:30–15:00 / 19:00–23:00', 'Restaurant gastronomique tunisien dans un palais du XVIIe siècle. Spécialités régionales raffinées : brik, couscous royal, tajine d''agneau. Classé meilleur restaurant de Tunisie.', TRUE),
(5, 'Café Saf Saf – Sidi Bou Said', 'restaurant', 'Place Sidi Bou Said, Sidi Bou Said', 36.8711, 10.3413, 4.6, 2100, '+216 71 740 267', '08:00 – 23:00', 'Café historique avec vue panoramique sur la Méditerranée. Célèbre pour son thé à la menthe et ses bambalouni (beignets). Ambiance unique dans le village bleu et blanc.', TRUE),
(6, 'Restaurant Le Berbère', 'restaurant', 'Place du Gouvernement, Médina de Tunis', 36.7985, 10.1702, 4.7, 512, '+216 71 560 988', '12:00 – 23:00', 'Cuisine tunisienne authentique dans un riad traditionnel de la Médina. Couscous, tajines, brik à l''oeuf et pâtisseries locales. Cadre exceptionnel.', TRUE),
(7, 'Pharmacie Centrale de Tunis', 'pharmacie', '33 Avenue Habib Bourguiba, Tunis', 36.7994, 10.1823, 4.4, 210, '+216 71 330 880', 'Lun-Sam : 08:00–20:00 (garde de nuit)', 'Grande pharmacie en centre-ville avec large gamme de médicaments, matériel médical et parapharmacie. Service de garde nocturne.', TRUE),
(8, 'Pharmacie El Menzah', 'pharmacie', 'Avenue Tahar Ben Ammar, El Menzah, Tunis', 36.8378, 10.1959, 4.5, 145, '+216 71 234 100', 'Lun-Sam : 08:30–19:30', 'Pharmacie moderne dans le quartier résidentiel d''El Menzah. Conseils personnalisés, médicaments sur ordonnance et sans ordonnance.', TRUE),
(9, 'Hôpital Charles Nicolle', 'hopital', 'Boulevard du 9 Avril 1938, Tunis', 36.8193, 10.1649, 4.1, 430, '+216 71 578 000', 'Urgences 24h/24 – 7j/7', 'Principal hôpital universitaire de Tunis. Services d''urgences, chirurgie, cardiologie, pédiatrie et réanimation. Centre de traumatologie.', TRUE),
(10, 'Clinique Les Oliviers', 'hopital', 'Avenue Taïeb Mehiri, La Soukra, Tunis', 36.8620, 10.2150, 4.6, 318, '+216 71 768 777', 'Urgences 24h/24 – 7j/7', 'Clinique privée de référence à Tunis. Médecine générale, chirurgie orthopédique, cardiologie, gynécologie et maternité.', TRUE),
(11, 'Sûreté Nationale – Tunis Centre', 'commissariat', 'Avenue Habib Bourguiba, Tunis', 36.7986, 10.1793, 3.9, 87, '+216 71 340 880', '24h/24 – 7j/7', 'Commissariat central de Tunis. Déclarations de vol, perte de documents, assistance aux voyageurs étrangers. Permanence 24h/24.', TRUE),
(12, 'Commissariat de La Marsa', 'commissariat', 'Avenue de la République, La Marsa', 36.8783, 10.3255, 4.0, 62, '+216 71 774 133', '24h/24 – 7j/7', 'Commissariat de police de La Marsa. Assistance aux touristes, déclaration de vols, urgences policières.', TRUE),
(13, 'Médina de Tunis (UNESCO)', 'site_touristique', 'Médina, Tunis', 36.7984, 10.1714, 4.9, 5600, '+216 71 260 063', '08:00 – 20:00', 'Médina classée au patrimoine mondial de l''UNESCO. Souks, mosquée Zitouna, palais beylicaux, artisanat traditionnel.', TRUE),
(14, 'Site Archéologique de Carthage', 'site_touristique', 'Carthage, Tunis', 36.8528, 10.3238, 4.8, 3800, '+216 71 730 036', '08:30–17:00', 'Vestiges de l''antique Carthage classés UNESCO. Thermes d''Antonin, colline de Byrsa, musée national. Histoire de 3000 ans.', TRUE),
(15, 'Village de Sidi Bou Said', 'site_touristique', 'Sidi Bou Said, Gouvernorat de Tunis', 36.8711, 10.3412, 4.9, 7200, NULL, 'Accès libre – commerces 09:00–22:00', 'Village pittoresque aux maisons blanches et bleues surplombant la Méditerranée. Palais Ennejma Ezzahra, galeries d''art, cafés et ruelles authentiques.', TRUE),
(16, 'Musée National du Bardo', 'site_touristique', 'Le Bardo, Tunis', 36.8093, 10.1349, 4.7, 4100, '+216 71 513 842', 'Mar-Dim : 09:30–17:00', 'L''un des plus grands musées d''Afrique du Nord. Collection de mosaïques romaines exceptionnelle, antiquités préhistoriques et islamiques.', TRUE),
(17, 'Amphithéâtre d''El Jem (UNESCO)', 'site_touristique', 'El Jem, Gouvernorat de Mahdia', 35.2966, 10.7068, 4.9, 6500, '+216 73 630 411', '08:00 – 19:00', 'Troisième plus grand amphithéâtre romain du monde, classé UNESCO. Capacité de 35 000 spectateurs.', TRUE),
(18, 'Souk des Chèchias – Médina', 'commerce', 'Souk des Chèchias, Médina, Tunis', 36.7991, 10.1708, 4.6, 890, NULL, 'Lun-Sam : 09:00–19:00', 'Souk traditionnel spécialisé dans la fabrication artisanale de la chéchia, coiffure tunisienne emblématique.', TRUE),
(19, 'Centre Commercial Azur City', 'commerce', 'Route de La Marsa, La Soukra, Tunis', 36.8589, 10.2289, 4.3, 1650, '+216 71 868 000', '10:00–22:00 (7j/7)', 'Grand centre commercial moderne avec enseignes nationales et internationales, cinéma multiplexe et food court.', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Réinitialisation de la séquence pour éviter les conflits d'ID
SELECT setval('places_id_seq', (SELECT MAX(id) FROM places));

-- Avis de test pour The Residence Tunis
INSERT INTO reviews (place_id, author_name, rating, safety_level, visit_date, comment, recommends)
VALUES
(1, 'Alexandre_T', 4.8, 'tres_sur', NOW() - INTERVAL '3 days', 'Endroit exceptionnel face à la mer, très sécurisé et personnel très professionnel.', TRUE),
(1, 'Yasmine_B', 5.0, 'tres_sur', NOW() - INTERVAL '10 days', 'Service de conciergerie remarquable, spa magnifique et chambres d''une propreté irréprochable.', TRUE);

