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

        log.info("Initialisation du jeu de données SafeTrip dans la base H2...");

        Place p1 = new Place(null, "Grand Hôtel Blue Palace", "hotel",
                "14 Avenue de la République, Centre-Ville", 41.0082, 28.9784, 0.6, 4.8, 142,
                "+216 71 234 567", "24h / 24 - 7j / 7",
                "Hôtel 4 étoiles de luxe avec vue panoramique, piscine et réception ouverte en continu.",
                null, true);

        Place p2 = new Place(null, "Restaurant Le Bosphore Gourmand", "restaurant",
                "28 Rue des Délices, Quartier Historique", 41.0122, 28.9760, 0.3, 4.9, 320,
                "+216 71 890 123", "11:30 - 23:00",
                "Spécialités locales et méditerranéennes, terrasse chaleureuse et plats végétariens.",
                null, true);

        Place p3 = new Place(null, "Pharmacie Centrale 24/7", "pharmacie",
                "5 Place Centrale, face au métro", 41.0095, 28.9720, 0.2, 4.6, 88,
                "+216 71 345 678", "Ouvert 24h/24 (Garde de nuit)",
                "Pharmacie de garde, médicaments d'urgence, matériel de premiers secours et tests rapides.",
                null, true);

        Place p4 = new Place(null, "Hôpital Régional d'Urgence", "hopital",
                "80 Boulevard de la Santé", 41.0150, 28.9650, 1.8, 4.3, 215,
                "+216 71 999 112", "Urgences 24h/24",
                "Service d'urgences médicales générales, chirurgie, service d'ambulance et radiologie.",
                null, true);

        Place p5 = new Place(null, "Commissariat Central de Police", "commissariat",
                "12 Rue de la Sécurité Publique", 41.0050, 28.9800, 1.1, 4.0, 45,
                "+216 71 197 000", "24h / 24",
                "Poste de police principal. Déclaration de vol, assistance aux voyageurs et objets perdus.",
                null, true);

        Place p6 = new Place(null, "Grande Mosquée & Musée Historique", "site_touristique",
                "Place du Patrimoine, Vieille Ville", 41.0055, 28.9768, 0.9, 5.0, 950,
                "+216 71 444 555", "08:30 - 18:00",
                "Chef-d'œuvre architectural incontournable avec visites guidées multilingues.",
                null, true);

        Place p7 = new Place(null, "Boutique & Marché Artisanal SafeSouk", "commerce",
                "33 Allée des Artisans", 41.0070, 28.9740, 0.5, 4.4, 160,
                "+216 71 678 901", "09:00 - 20:00",
                "Souvenirs, artisanat traditionnel, épices, cuir et produits du terroir certifiés.",
                null, true);

        Place p8 = new Place(null, "Hôtel Belle Époque", "hotel",
                "7 Boulevard Maritime", 41.0110, 28.9850, 1.4, 4.2, 98,
                "+216 71 333 222", "Réception 06:00 - 00:00",
                "Charmant établissement proche des transports et des berges, ambiance calme et conviviale.",
                null, true);

        Place p9 = new Place(null, "Café & Bistro L'Escale", "restaurant",
                "18 Rue Traversière", 41.0065, 28.9795, 0.4, 4.7, 185,
                "+216 71 777 888", "07:30 - 22:30",
                "Café de spécialité, brunchs, sandwiches gourmets et connexion Wi-Fi haut débit pour voyageurs.",
                null, true);

        List<Place> savedPlaces = placeRepository.saveAll(Arrays.asList(p1, p2, p3, p4, p5, p6, p7, p8, p9));
        log.info("{} lieux insérés avec succès.", savedPlaces.size());

        // Insertion d'avis initiaux
        if (!savedPlaces.isEmpty()) {
            Place bluePalace = savedPlaces.get(0);
            Review r1 = new Review(null, bluePalace.getId(), "Alexandre_T", 4.8, "tres_sur",
                    LocalDateTime.now().minusDays(3),
                    "Endroit très accueillant et rassurant pour les voyageurs. Personnel parlant anglais et quartier sécurisé même en soirée.",
                    true, LocalDateTime.now().minusDays(3));

            Review r2 = new Review(null, bluePalace.getId(), "Sophie_M", 5.0, "tres_sur",
                    LocalDateTime.now().minusDays(10),
                    "Chambres impeccables et service de conciergerie remarquable. Très bon emplacement.",
                    true, LocalDateTime.now().minusDays(10));

            reviewRepository.saveAll(Arrays.asList(r1, r2));
            log.info("Avis de test insérés avec succès.");
        }
    }
}
