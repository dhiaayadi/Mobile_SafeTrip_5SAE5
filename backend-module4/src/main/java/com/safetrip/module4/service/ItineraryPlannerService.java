package com.safetrip.module4.service;

import com.safetrip.module4.dto.DayPlanResponse;
import com.safetrip.module4.dto.PlanRequest;
import com.safetrip.module4.dto.PlanStep;
import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.repository.ActivityRepository;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ItineraryPlannerService {

    private final ActivityRepository activityRepository;

    public ItineraryPlannerService(ActivityRepository activityRepository) {
        this.activityRepository = activityRepository;
    }

    /**
     * Generate an intelligent chronological day plan based on selected activities,
     * travel times, distances, estimated durations, and opening hours.
     */
    public DayPlanResponse generatePlan(PlanRequest request) {
        String startTimeStr = (request.getStartTime() != null && !request.getStartTime().isBlank())
                ? request.getStartTime() : "09:00";
        int currentMinutes = parseTimeToMinutes(startTimeStr);
        Integer endMinutes = (request.getEndTime() != null && !request.getEndTime().isBlank())
                ? parseTimeToMinutes(request.getEndTime()) : null;

        String startLocName = (request.getStartLocationName() != null && !request.getStartLocationName().isBlank())
                ? request.getStartLocationName() : "Hôtel";
        String transport = (request.getTransportMode() != null) ? request.getTransportMode().toLowerCase() : "car";

        // Fetch activities
        List<Activity> selectedActivities = new ArrayList<>();
        if (request.getActivityIds() != null && !request.getActivityIds().isEmpty()) {
            selectedActivities = activityRepository.findAllById(request.getActivityIds());
        }

        // Fallback: If no activities selected, take first 4 activities from DB
        if (selectedActivities.isEmpty()) {
            selectedActivities = activityRepository.findAll().stream().limit(4).toList();
            selectedActivities = new ArrayList<>(selectedActivities);
        }

        if (selectedActivities.isEmpty()) {
            return DayPlanResponse.builder()
                    .success(false)
                    .message("Aucune activité disponible pour planifier l'itinéraire.")
                    .build();
        }

        // Determine starting coords (defaults to hotel or Tunis city center 36.8065, 10.1815)
        double currentLat = (request.getStartLatitude() != null) ? request.getStartLatitude() : 36.8065;
        double currentLng = (request.getStartLongitude() != null) ? request.getStartLongitude() : 10.1815;
        // If user didn't provide start coords, check first activity location
        if (request.getStartLatitude() == null && !selectedActivities.isEmpty() && selectedActivities.get(0).getLatitude() != null) {
            currentLat = selectedActivities.get(0).getLatitude() - 0.015; // slightly offset as hotel
            currentLng = selectedActivities.get(0).getLongitude() - 0.015;
        }

        List<PlanStep> steps = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        List<String> excluded = new ArrayList<>();

        int stepCounter = 1;
        double totalDistance = 0.0;
        int totalTravelTime = 0;

        // Step 1: Departure from start location
        steps.add(PlanStep.builder()
                .stepNumber(stepCounter++)
                .startTime(formatMinutesToTime(currentMinutes))
                .endTime(formatMinutesToTime(currentMinutes))
                .type("departure")
                .title("Départ : " + startLocName)
                .description("Début de votre journée d'exploration SafeTrip")
                .location(startLocName)
                .latitude(currentLat)
                .longitude(currentLng)
                .distanceKm(0.0)
                .durationMinutes(0)
                .build());

        List<Activity> unvisited = new ArrayList<>(selectedActivities);

        while (!unvisited.isEmpty()) {
            // Check if lunch time (12:00 to 13:30) and prioritize restaurant if available
            Activity nextActivity = null;
            if (currentMinutes >= 720 && currentMinutes <= 810) {
                nextActivity = unvisited.stream()
                        .filter(a -> "restaurant".equalsIgnoreCase(a.getCategory()) || "food".equalsIgnoreCase(a.getCategory()))
                        .findFirst()
                        .orElse(null);
            }

            // Otherwise, choose nearest neighbor
            if (nextActivity == null) {
                final double cLat = currentLat;
                final double cLng = currentLng;
                nextActivity = unvisited.stream()
                        .min(Comparator.comparingDouble(a -> calculateDistanceKm(cLat, cLng,
                                a.getLatitude() != null ? a.getLatitude() : cLat,
                                a.getLongitude() != null ? a.getLongitude() : cLng)))
                        .orElse(unvisited.get(0));
            }

            unvisited.remove(nextActivity);

            double actLat = nextActivity.getLatitude() != null ? nextActivity.getLatitude() : currentLat;
            double actLng = nextActivity.getLongitude() != null ? nextActivity.getLongitude() : currentLng;
            double distanceKm = calculateDistanceKm(currentLat, currentLng, actLat, actLng);
            int travelDuration = estimateTravelMinutes(distanceKm, transport);

            // Arrival time at next activity
            int arrivalMinutes = currentMinutes + travelDuration;

            // Opening hours & duration
            int[] openingHours = getOpeningHoursMinutes(nextActivity.getCategory());
            int openMinutes = openingHours[0];
            int closeMinutes = openingHours[1];
            int activityDuration = estimateActivityDurationMinutes(nextActivity.getCategory());

            // Check if arrives before opening
            String stepWarning = null;
            if (arrivalMinutes < openMinutes) {
                int waitMins = openMinutes - arrivalMinutes;
                stepWarning = "Ouverture à " + formatMinutesToTime(openMinutes) + " (attente de " + waitMins + " min)";
                arrivalMinutes = openMinutes; // wait for opening
            } else if (arrivalMinutes >= closeMinutes) {
                stepWarning = "⚠️ Attention : le lieu ferme à " + formatMinutesToTime(closeMinutes);
                warnings.add(nextActivity.getName() + " est fermé à votre arrivée (" + formatMinutesToTime(arrivalMinutes) + ").");
            }

            int departureMinutes = arrivalMinutes + activityDuration;

            // Check end of day limit
            if (endMinutes != null && arrivalMinutes >= endMinutes) {
                excluded.add(nextActivity.getName() + " (dépassait votre heure de fin " + formatMinutesToTime(endMinutes) + ")");
                continue;
            } else if (endMinutes != null && departureMinutes > endMinutes) {
                stepWarning = (stepWarning != null ? stepWarning + " | " : "") +
                        "Fin écourtée pour respecter votre horaire de retour (" + formatMinutesToTime(endMinutes) + ")";
                departureMinutes = endMinutes;
                activityDuration = Math.max(20, departureMinutes - arrivalMinutes);
            }

            // Add travel step if distance > 0.05 km
            if (distanceKm > 0.05) {
                steps.add(PlanStep.builder()
                        .stepNumber(stepCounter++)
                        .startTime(formatMinutesToTime(currentMinutes))
                        .endTime(formatMinutesToTime(currentMinutes + travelDuration))
                        .type("travel")
                        .title("Trajet vers " + nextActivity.getName())
                        .description(String.format("Distance : %.1f km (%s, env. %d min)", distanceKm, getTransportLabel(transport), travelDuration))
                        .distanceKm(Math.round(distanceKm * 10.0) / 10.0)
                        .durationMinutes(travelDuration)
                        .build());

                totalDistance += distanceKm;
                totalTravelTime += travelDuration;
            }

            // Add activity step
            String stepType = ("restaurant".equalsIgnoreCase(nextActivity.getCategory()) || "food".equalsIgnoreCase(nextActivity.getCategory()))
                    ? "meal" : "activity";

            steps.add(PlanStep.builder()
                    .stepNumber(stepCounter++)
                    .startTime(formatMinutesToTime(arrivalMinutes))
                    .endTime(formatMinutesToTime(departureMinutes))
                    .type(stepType)
                    .title(nextActivity.getName())
                    .description(nextActivity.getDescription())
                    .activityId(nextActivity.getId())
                    .category(nextActivity.getCategory())
                    .location(nextActivity.getLocation())
                    .imageUrl(nextActivity.getImageUrl())
                    .latitude(actLat)
                    .longitude(actLng)
                    .distanceKm(Math.round(distanceKm * 10.0) / 10.0)
                    .durationMinutes(activityDuration)
                    .warning(stepWarning)
                    .openingTime(formatMinutesToTime(openMinutes))
                    .closingTime(formatMinutesToTime(closeMinutes))
                    .build());

            currentMinutes = departureMinutes;
            currentLat = actLat;
            currentLng = actLng;
        }

        // Return step to starting location
        double returnDist = calculateDistanceKm(currentLat, currentLng,
                (request.getStartLatitude() != null ? request.getStartLatitude() : 36.8065),
                (request.getStartLongitude() != null ? request.getStartLongitude() : 10.1815));
        int returnTime = estimateTravelMinutes(returnDist, transport);

        steps.add(PlanStep.builder()
                .stepNumber(stepCounter++)
                .startTime(formatMinutesToTime(currentMinutes))
                .endTime(formatMinutesToTime(currentMinutes + returnTime))
                .type("return")
                .title("Retour : " + startLocName)
                .description(String.format("Fin de journée. Trajet retour : %.1f km (%d min)", returnDist, returnTime))
                .location(startLocName)
                .distanceKm(Math.round(returnDist * 10.0) / 10.0)
                .durationMinutes(returnTime)
                .build());

        totalDistance += returnDist;
        totalTravelTime += returnTime;
        int finalMinutes = currentMinutes + returnTime;

        int totalDayMinutes = finalMinutes - parseTimeToMinutes(startTimeStr);

        return DayPlanResponse.builder()
                .success(true)
                .message("Itinéraire chronologique généré avec succès !")
                .dayStartTime(startTimeStr)
                .dayEndTime(formatMinutesToTime(finalMinutes))
                .totalActivitiesPlanned(steps.stream().filter(s -> "activity".equals(s.getType()) || "meal".equals(s.getType())).toList().size())
                .totalDistanceKm(Math.round(totalDistance * 10.0) / 10.0)
                .totalDurationMinutes(totalDayMinutes)
                .totalTravelMinutes(totalTravelTime)
                .steps(steps)
                .warnings(warnings)
                .excludedActivities(excluded)
                .build();
    }

    /**
     * Haversine formula to compute great-circle distance between two GPS coordinates in kilometers.
     */
    public static double calculateDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        if (Double.isNaN(lat1) || Double.isNaN(lon1) || Double.isNaN(lat2) || Double.isNaN(lon2)) {
            return 3.0; // fallback standard city distance
        }
        final int R = 6371; // Earth radius in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    /**
     * Estimates travel duration in minutes based on distance and transport mode.
     */
    private int estimateTravelMinutes(double distanceKm, String transportMode) {
        if (distanceKm <= 0.05) return 0;

        return switch (transportMode) {
            case "walk" -> Math.max(5, (int) Math.round((distanceKm / 4.5) * 60)); // ~4.5 km/h
            case "transit" -> Math.max(12, (int) Math.round((distanceKm / 20.0) * 60) + 8); // 20 km/h + 8 min wait
            case "car" -> Math.max(8, (int) Math.round((distanceKm / 30.0) * 60) + 5); // 30 km/h in city + 5 min parking
            default -> Math.max(8, (int) Math.round((distanceKm / 30.0) * 60) + 5);
        };
    }

    /**
     * Estimated duration in minutes for an activity category.
     */
    private int estimateActivityDurationMinutes(String category) {
        if (category == null) return 60;
        return switch (category.toLowerCase()) {
            case "museum", "culture" -> 90;
            case "restaurant", "food" -> 75;
            case "nature", "beach", "sport" -> 120;
            case "shopping" -> 60;
            default -> 60;
        };
    }

    /**
     * Returns [openingMinutes, closingMinutes] from midnight for a category.
     */
    private int[] getOpeningHoursMinutes(String category) {
        if (category == null) return new int[]{480, 1320}; // 08:00 - 22:00
        return switch (category.toLowerCase()) {
            case "museum", "culture" -> new int[]{540, 1020}; // 09:00 - 17:00
            case "restaurant", "food" -> new int[]{690, 1380}; // 11:30 - 23:00
            case "shopping" -> new int[]{570, 1200}; // 09:30 - 20:00
            case "nature", "beach" -> new int[]{480, 1140}; // 08:00 - 19:00
            case "sport" -> new int[]{510, 1110}; // 08:30 - 18:30
            default -> new int[]{480, 1320}; // 08:00 - 22:00
        };
    }

    private String getTransportLabel(String transportMode) {
        return switch (transportMode) {
            case "walk" -> "à pied";
            case "transit" -> "en transport";
            case "car" -> "en voiture / taxi";
            default -> "en trajet";
        };
    }

    private int parseTimeToMinutes(String timeStr) {
        try {
            String[] parts = timeStr.trim().split(":");
            return Integer.parseInt(parts[0]) * 60 + Integer.parseInt(parts[1]);
        } catch (Exception e) {
            return 540; // 09:00
        }
    }

    private String formatMinutesToTime(int totalMinutes) {
        int hours = (totalMinutes / 60) % 24;
        int mins = totalMinutes % 60;
        return String.format("%02d:%02d", hours, mins);
    }
}
