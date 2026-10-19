package com.safetrip.module4.config;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.repository.ActivityRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Seeds the database with sample activities/places for demo and development.
 * Only inserts data if the activities table is empty.
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final ActivityRepository activityRepository;

    public DataSeeder(ActivityRepository activityRepository) {
        this.activityRepository = activityRepository;
    }

    @Override
    public void run(String... args) {
        if (activityRepository.count() > 0) {
            System.out.println("✅ Activities already seeded (" + activityRepository.count() + " found)");
            return;
        }

        System.out.println("🌱 Seeding sample activities...");

        // Culture
        seed("Musée du Bardo", "Le plus grand musée archéologique d'Afrique du Nord, célèbre pour ses mosaïques romaines.", "culture", "Tunis", 36.8095, 10.1345, "https://images.unsplash.com/photo-1566073771259-6a8506099945", "[\"histoire\",\"art\",\"musée\"]");
        seed("Médina de Tunis", "Classée patrimoine mondial UNESCO, un dédale de ruelles et de souks traditionnels.", "culture", "Tunis", 36.7986, 10.1710, "https://images.unsplash.com/photo-1539635278303-d4002c07eae3", "[\"histoire\",\"shopping\",\"tradition\"]");
        seed("Amphithéâtre d'El Jem", "L'un des plus grands amphithéâtres romains au monde, classé UNESCO.", "culture", "El Jem", 35.2960, 10.7076, "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9", "[\"histoire\",\"romain\",\"architecture\"]");
        seed("Site archéologique de Carthage", "Ruines antiques de l'empire carthaginois et romain surplombant la mer.", "culture", "Carthage", 36.8528, 10.3233, "https://images.unsplash.com/photo-1504893524553-b855bce32c67", "[\"histoire\",\"romain\",\"archéologie\"]");

        // Nature
        seed("Parc National d'Ichkeul", "Réserve naturelle UNESCO, paradis des oiseaux migrateurs et de la biodiversité.", "nature", "Bizerte", 37.1580, 9.6630, "https://images.unsplash.com/photo-1441974231531-c6227db76b6e", "[\"nature\",\"oiseaux\",\"lac\"]");
        seed("Oasis de Tozeur", "Palmeraie spectaculaire de 1000 hectares au cœur du désert tunisien.", "nature", "Tozeur", 33.9197, 8.1335, "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", "[\"désert\",\"palmeraie\",\"oasis\"]");
        seed("Désert de Douz", "Porte du Sahara, dunes infinies et excursions en dromadaire.", "nature", "Douz", 33.4543, 9.0262, "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9", "[\"désert\",\"sahara\",\"aventure\"]");
        seed("Île de Djerba", "Île méditerranéenne aux plages paradisiaques et à la culture berbère.", "beach", "Djerba", 33.8076, 10.8451, "https://images.unsplash.com/photo-1507525428034-b723cf961d3e", "[\"plage\",\"île\",\"mer\"]");

        // Sport & Adventure
        seed("Plongée à Tabarka", "Spots de plongée exceptionnels avec récifs coralliens et épaves.", "sport", "Tabarka", 36.9542, 8.7580, "https://images.unsplash.com/photo-1544551763-46a013bb70d5", "[\"plongée\",\"mer\",\"sport\"]");
        seed("Randonnée à Aïn Draham", "Forêts de chênes-lièges et sentiers de montagne dans le nord-ouest.", "sport", "Ain Draham", 36.7797, 8.6870, "https://images.unsplash.com/photo-1551632811-561732d1e306", "[\"randonnée\",\"forêt\",\"montagne\"]");
        seed("Kitesurf à Hammamet", "Conditions idéales pour le kitesurf et sports nautiques.", "sport", "Hammamet", 36.4000, 10.6167, "https://images.unsplash.com/photo-1559339352-11d035aa65de", "[\"kitesurf\",\"sport\",\"mer\"]");

        // Food & Restaurant
        seed("Dar El Jeld", "Restaurant gastronomique dans un palais du 18ème siècle, cuisine tunisienne raffinée.", "restaurant", "Tunis", 36.7992, 10.1707, "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4", "[\"gastronomie\",\"traditionnel\",\"luxe\"]");
        seed("Marché Central de Tunis", "Marché historique débordant de produits frais, épices et spécialités locales.", "food", "Tunis", 36.8008, 10.1800, "https://images.unsplash.com/photo-1488459716781-31db52582fe9", "[\"food\",\"marché\",\"épices\"]");
        seed("Café des Nattes", "Café traditionnel emblématique de Sidi Bou Saïd avec vue panoramique.", "food", "Sidi Bou Said", 36.8687, 10.3470, "https://images.unsplash.com/photo-1445116572660-236099ec97a0", "[\"café\",\"vue\",\"tradition\"]");

        // Shopping
        seed("Souk El Attarine", "Souk des parfumeurs dans la médina, essences et artisanat traditionnel.", "shopping", "Tunis", 36.7985, 10.1714, "https://images.unsplash.com/photo-1555529669-e69e7aa0ba9a", "[\"shopping\",\"artisanat\",\"parfum\"]");

        // Museum
        seed("Musée de Sousse", "Collection archéologique remarquable avec mosaïques et objets puniques.", "museum", "Sousse", 35.8256, 10.6369, "https://images.unsplash.com/photo-1554907984-15263bfd63bd", "[\"musée\",\"archéologie\",\"mosaïques\"]");

        System.out.println("✅ Seeded " + activityRepository.count() + " sample activities");
    }

    private void seed(String name, String description, String category,
                      String location, double lat, double lng,
                      String imageUrl, String tags) {
        Activity activity = Activity.builder()
                .id(UUID.randomUUID().toString())
                .name(name)
                .description(description)
                .category(category)
                .location(location)
                .latitude(lat)
                .longitude(lng)
                .imageUrl(imageUrl)
                .tags(tags)
                .build();
        activityRepository.save(activity);
    }
}
