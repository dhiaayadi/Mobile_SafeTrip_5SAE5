package com.safetrip.config;

import com.safetrip.model.Place;
import com.safetrip.model.Review;
import com.safetrip.repository.PlaceRepository;
import com.safetrip.repository.ReviewRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final PlaceRepository placeRepository;
    private final ReviewRepository reviewRepository;

    @Autowired
    public DataInitializer(PlaceRepository placeRepository, ReviewRepository reviewRepository) {
        this.placeRepository = placeRepository;
        this.reviewRepository = reviewRepository;
    }

    @Override
    public void run(String... args) {
        if (placeRepository.count() > 0) {
            log.info("Base de données déjà initialisée avec {} lieux.", placeRepository.count());
            return;
        }

        log.info("Initialisation du jeu de données SafeTrip (Lieux réels en Tunisie) dans la base...");

        // ── HÔTELS ──────────────────────────────────────────────────────────
        Place p1 = new Place(null, "The Residence Tunis", "hotel",
                "Les Côtes de Carthage, La Marsa, Tunis", 36.8778, 10.3242, 0.0, 4.8, 1240,
                "+216 71 910 101", "24h/24 – 7j/7",
                "Hôtel 5 étoiles de luxe au bord de la mer à La Marsa. Piscines, spa, restaurants gastronomiques et vue imprenable sur la Méditerranée.",
                null, true);

        Place p2 = new Place(null, "Hôtel Africa Tunis", "hotel",
                "Avenue Habib Bourguiba, Tunis Centre", 36.7992, 10.1808, 0.0, 4.3, 876,
                "+216 71 347 477", "24h/24 – 7j/7",
                "Hôtel emblématique sur l'avenue Habib Bourguiba, en plein centre de Tunis. Vue panoramique depuis les chambres supérieures, restaurant rooftop.",
                null, true);

        Place p3 = new Place(null, "Laico Tunis", "hotel",
                "Avenue de la Ligue Arabe, Tunis", 36.8120, 10.1728, 0.0, 4.5, 654,
                "+216 71 788 100", "24h/24 – 7j/7",
                "Hôtel 5 étoiles au coeur de Tunis avec piscine extérieure, centre d'affaires et plusieurs restaurants. Idéal pour voyageurs d'affaires et touristes.",
                null, true);

        // ── RESTAURANTS ─────────────────────────────────────────────────────
        Place p4 = new Place(null, "Restaurant Dar El Jeld", "restaurant",
                "5-10 Rue Dar El Jeld, Médina de Tunis", 36.7978, 10.1685, 0.0, 4.9, 980,
                "+216 71 560 916", "12:30–15:00 / 19:00–23:00",
                "Restaurant gastronomique tunisien dans un palais du XVIIe siècle. Spécialités régionales raffinées : brik, couscous royal, tajine d'agneau. Classé meilleur restaurant de Tunisie.",
                null, true);

        Place p5 = new Place(null, "Café Saf Saf – Sidi Bou Said", "restaurant",
                "Place Sidi Bou Said, Sidi Bou Said", 36.8711, 10.3413, 0.0, 4.6, 2100,
                "+216 71 740 267", "08:00 – 23:00",
                "Café historique avec vue panoramique sur la Méditerranée. Célèbre pour son thé à la menthe et ses bambalouni (beignets). Ambiance unique dans le village bleu et blanc.",
                null, true);

        // ── PHARMACIES ──────────────────────────────────────────────────────
        Place p6 = new Place(null, "Pharmacie Centrale de Tunis", "pharmacie",
                "33 Avenue Habib Bourguiba, Tunis", 36.7994, 10.1823, 0.0, 4.4, 210,
                "+216 71 330 880", "Lun-Sam : 08:00–20:00 (garde de nuit)",
                "Grande pharmacie en centre-ville avec large gamme de médicaments, matériel médical et parapharmacie. Service de garde nocturne.",
                null, true);

        Place p7 = new Place(null, "Pharmacie El Menzah", "pharmacie",
                "Avenue Tahar Ben Ammar, El Menzah, Tunis", 36.8378, 10.1959, 0.0, 4.5, 145,
                "+216 71 234 100", "Lun-Sam : 08:30–19:30",
                "Pharmacie moderne dans le quartier résidentiel d'El Menzah. Conseils personnalisés, médicaments sur ordonnance et sans ordonnance.",
                null, true);

        // ── HÔPITAUX ────────────────────────────────────────────────────────
        Place p8 = new Place(null, "Hôpital Charles Nicolle", "hopital",
                "Boulevard du 9 Avril 1938, Tunis", 36.8193, 10.1649, 0.0, 4.1, 430,
                "+216 71 578 000", "Urgences 24h/24 – 7j/7",
                "Principal hôpital universitaire de Tunis. Services d'urgences, chirurgie, cardiologie, pédiatrie et réanimation. Centre de traumatologie.",
                null, true);

        Place p9 = new Place(null, "Clinique Les Oliviers", "hopital",
                "Avenue Taïeb Mehiri, La Soukra, Tunis", 36.8620, 10.2150, 0.0, 4.6, 318,
                "+216 71 768 777", "Urgences 24h/24 – 7j/7",
                "Clinique privée de référence à Tunis. Médecine générale, chirurgie orthopédique, cardiologie, gynécologie et maternité.",
                null, true);

        // ── COMMISSARIATS ───────────────────────────────────────────────────
        Place p10 = new Place(null, "Sûreté Nationale – Tunis Centre", "commissariat",
                "Avenue Habib Bourguiba, Tunis", 36.7986, 10.1793, 0.0, 3.9, 87,
                "+216 71 340 880", "24h/24 – 7j/7",
                "Commissariat central de Tunis. Déclarations de vol, perte de documents, assistance aux voyageurs étrangers. Permanence 24h/24.",
                null, true);

        Place p11 = new Place(null, "Commissariat de La Marsa", "commissariat",
                "Avenue de la République, La Marsa", 36.8783, 10.3255, 0.0, 4.0, 62,
                "+216 71 774 133", "24h/24 – 7j/7",
                "Commissariat de police de La Marsa. Assistance aux touristes, déclaration de vols, urgences policières.",
                null, true);

        // ── SITES TOURISTIQUES ──────────────────────────────────────────────
        Place p12 = new Place(null, "Médina de Tunis (UNESCO)", "site_touristique",
                "Médina, Tunis", 36.7984, 10.1714, 0.0, 4.9, 5600,
                "+216 71 260 063", "08:00 – 20:00",
                "Médina classée au patrimoine mondial de l'UNESCO. Souks, mosquée Zitouna, palais beylicaux, artisanat traditionnel.",
                null, true);

        Place p13 = new Place(null, "Site Archéologique de Carthage", "site_touristique",
                "Carthage, Tunis", 36.8528, 10.3238, 0.0, 4.8, 3800,
                "+216 71 730 036", "08:30–17:00",
                "Vestiges de l'antique Carthage classés UNESCO. Thermes d'Antonin, colline de Byrsa, musée national. Histoire de 3000 ans.",
                null, true);

        Place p14 = new Place(null, "Village de Sidi Bou Said", "site_touristique",
                "Sidi Bou Said, Gouvernorat de Tunis", 36.8711, 10.3412, 0.0, 4.9, 7200,
                null, "Accès libre – commerces 09:00–22:00",
                "Village pittoresque aux maisons blanches et bleues surplombant la Méditerranée. Palais Ennejma Ezzahra, galeries d'art, cafés et ruelles authentiques.",
                null, true);

        Place p15 = new Place(null, "Musée National du Bardo", "site_touristique",
                "Le Bardo, Tunis", 36.8093, 10.1349, 0.0, 4.7, 4100,
                "+216 71 513 842", "Mar-Dim : 09:30–17:00",
                "L'un des plus grands musées d'Afrique du Nord. Collection de mosaïques romaines exceptionnelle, antiquités préhistoriques et islamiques.",
                null, true);

        Place p16 = new Place(null, "Amphithéâtre d'El Jem (UNESCO)", "site_touristique",
                "El Jem, Gouvernorat de Mahdia", 35.2966, 10.7068, 0.0, 4.9, 6500,
                "+216 73 630 411", "08:00 – 19:00",
                "Troisième plus grand amphithéâtre romain du monde, classé UNESCO. Capacité de 35 000 spectateurs.",
                null, true);

        // ── COMMERCES ───────────────────────────────────────────────────────
        Place p17 = new Place(null, "Souk des Chèchias – Médina", "commerce",
                "Souk des Chèchias, Médina, Tunis", 36.7991, 10.1708, 0.0, 4.6, 890,
                null, "Lun-Sam : 09:00–19:00",
                "Souk traditionnel spécialisé dans la fabrication artisanale de la chéchia, coiffure tunisienne emblématique.",
                null, true);

        Place p18 = new Place(null, "Centre Commercial Azur City", "commerce",
                "Route de La Marsa, La Soukra, Tunis", 36.8589, 10.2289, 0.0, 4.3, 1650,
                "+216 71 868 000", "10:00–22:00 (7j/7)",
                "Grand centre commercial moderne avec enseignes nationales et internationales, cinéma multiplexe et food court.",
                null, true);

        List<Place> savedPlaces = placeRepository.saveAll(Arrays.asList(
                p1, p2, p3, p4, p5, p6, p7, p8, p9, p10, p11, p12, p13, p14, p15, p16, p17, p18
        ));
        log.info("{} lieux réels de Tunisie insérés avec succès.", savedPlaces.size());

        // Insertion d'avis initiaux pour The Residence Tunis
        if (!savedPlaces.isEmpty()) {
            Place theResidence = savedPlaces.get(0);
            Review r1 = new Review(null, theResidence.getId(), "Alexandre_T", 4.8, "tres_sur",
                    LocalDateTime.now().minusDays(3),
                    "Endroit exceptionnel face à la mer, très sécurisé et personnel très professionnel.",
                    true, LocalDateTime.now().minusDays(3));

            Review r2 = new Review(null, theResidence.getId(), "Yasmine_B", 5.0, "tres_sur",
                    LocalDateTime.now().minusDays(10),
                    "Service de conciergerie remarquable, spa magnifique et chambres d'une propreté irréprochable.",
                    true, LocalDateTime.now().minusDays(10));

            reviewRepository.saveAll(Arrays.asList(r1, r2));
            log.info("Avis réels insérés avec succès.");
        }
    }
}
