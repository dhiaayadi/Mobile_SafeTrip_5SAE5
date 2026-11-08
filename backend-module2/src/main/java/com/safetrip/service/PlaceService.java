package com.safetrip.service;

import com.safetrip.exception.ResourceNotFoundException;
import com.safetrip.model.Place;
import com.safetrip.repository.PlaceRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class PlaceService {

    private final PlaceRepository placeRepository;

    @Autowired
    public PlaceService(PlaceRepository placeRepository) {
        this.placeRepository = placeRepository;
    }

    public List<Place> searchPlaces(String type, String query, Double lat, Double lng, Double radiusKm) {
        String cleanType = (type != null && !type.trim().isEmpty() && !type.equalsIgnoreCase("all")) ? type.trim() : null;
        String cleanQuery = (query != null && !query.trim().isEmpty()) ? query.trim() : null;

        List<Place> places = placeRepository.searchPlaces(cleanType, cleanQuery);

        // Si position GPS fournie, calcul de la distance en km avec formule de Haversine
        if (lat != null && lng != null) {
            for (Place place : places) {
                if (place.getLatitude() != null && place.getLongitude() != null) {
                    double dist = calculateDistance(lat, lng, place.getLatitude(), place.getLongitude());
                    // Arrondi a 1 decimale
                    place.setDistance(Math.round(dist * 10.0) / 10.0);
                }
            }

            // Filtrage optionnel par rayon si specifie
            if (radiusKm != null && radiusKm > 0) {
                places = places.stream()
                        .filter(p -> p.getDistance() != null && p.getDistance() <= radiusKm)
                        .collect(Collectors.toList());
            }

            // Tri par distance croissante
            places.sort(Comparator.comparingDouble(p -> p.getDistance() != null ? p.getDistance() : Double.MAX_VALUE));
        }

        return places;
    }

    public Place getPlaceById(Long id, Double lat, Double lng) {
        Place place = placeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Lieu non trouvé avec l'id: " + id));

        if (lat != null && lng != null && place.getLatitude() != null && place.getLongitude() != null) {
            double dist = calculateDistance(lat, lng, place.getLatitude(), place.getLongitude());
            place.setDistance(Math.round(dist * 10.0) / 10.0);
        }

        return place;
    }

    public Place createPlace(Place place) {
        place.setId(null);
        if (place.getRating() == null) {
            place.setRating(5.0);
        }
        if (place.getReviewsCount() == null) {
            place.setReviewsCount(0);
        }
        if (place.getIsOpen() == null) {
            place.setIsOpen(true);
        }
        return placeRepository.save(place);
    }

    public Place updatePlace(Long id, Place updated) {
        Place existing = getPlaceById(id, null, null);
        existing.setName(updated.getName());
        existing.setType(updated.getType());
        existing.setAddress(updated.getAddress());
        existing.setLatitude(updated.getLatitude());
        existing.setLongitude(updated.getLongitude());
        existing.setPhoneNumber(updated.getPhoneNumber());
        existing.setOpeningHours(updated.getOpeningHours());
        existing.setDescription(updated.getDescription());
        existing.setImageUrl(updated.getImageUrl());
        if (updated.getIsOpen() != null) {
            existing.setIsOpen(updated.getIsOpen());
        }
        return placeRepository.save(existing);
    }

    public void deletePlace(Long id) {
        if (!placeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Lieu non trouvé avec l'id: " + id);
        }
        placeRepository.deleteById(id);
    }

    public List<String> getAvailableTypes() {
        return Arrays.asList("hotel", "restaurant", "pharmacie", "hopital", "commissariat", "site_touristique", "commerce");
    }

    /**
     * Calcul de distance geographique avec la formule de Haversine (en km)
     */
    public static double calculateDistance(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Rayon de la Terre en km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
