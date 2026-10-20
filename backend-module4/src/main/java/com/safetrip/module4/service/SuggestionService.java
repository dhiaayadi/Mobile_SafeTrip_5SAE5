package com.safetrip.module4.service;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.entity.Suggestion;
import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.repository.ActivityRepository;
import com.safetrip.module4.repository.SuggestionRepository;
import com.safetrip.module4.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
public class SuggestionService {

    private final SuggestionRepository suggestionRepository;
    private final ActivityRepository activityRepository;
    private final UserPreferenceRepository preferenceRepository;

    public SuggestionService(SuggestionRepository suggestionRepository,
                             ActivityRepository activityRepository,
                             UserPreferenceRepository preferenceRepository) {
        this.suggestionRepository = suggestionRepository;
        this.activityRepository = activityRepository;
        this.preferenceRepository = preferenceRepository;
    }

    public List<Suggestion> getActiveSuggestions(String userId) {
        return suggestionRepository.findActiveSuggestions(userId, LocalDateTime.now());
    }

    public List<Suggestion> getAllSuggestions(String userId) {
        return suggestionRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Suggestion dismissSuggestion(String id) {
        Suggestion suggestion = suggestionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Suggestion non trouvée"));
        suggestion.setIsDismissed(1);
        return suggestionRepository.save(suggestion);
    }

    /**
     * Generate contextual suggestions based on trigger type (weather, time, location, etc.)
     * Takes into account real GPS coordinates and weather data passed in triggerData.
     */
    public List<Suggestion> generateSuggestions(String userId, String triggerType, String triggerData) {
        UserPreference prefs = preferenceRepository.findByUserId(userId)
                .orElse(UserPreference.builder().userId(userId).build());

        List<Activity> activities = activityRepository.findAll();

        // Extract GPS if provided in triggerData
        Double userLat = extractDouble(triggerData, "latitude");
        Double userLng = extractDouble(triggerData, "longitude");
        Double temp = extractDouble(triggerData, "temp");
        String condition = extractString(triggerData, "condition");

        // Filter activities matching trigger
        List<Activity> filtered = activities.stream()
                .filter(activity -> matchesTrigger(activity, triggerType, prefs))
                .toList();

        // If GPS is available and trigger is "nearby", sort by real distance
        if (userLat != null && userLng != null && "nearby".equalsIgnoreCase(triggerType)) {
            final double uLat = userLat;
            final double uLng = userLng;
            filtered = filtered.stream()
                    .sorted(Comparator.comparingDouble(a -> {
                        double aLat = a.getLatitude() != null ? a.getLatitude() : uLat;
                        double aLng = a.getLongitude() != null ? a.getLongitude() : uLng;
                        return ItineraryPlannerService.calculateDistanceKm(uLat, uLng, aLat, aLng);
                    }))
                    .toList();
        }

        List<Suggestion> suggestions = filtered.stream()
                .limit(5)
                .map(activity -> {
                    Double dist = null;
                    if (userLat != null && userLng != null && activity.getLatitude() != null && activity.getLongitude() != null) {
                        dist = ItineraryPlannerService.calculateDistanceKm(userLat, userLng, activity.getLatitude(), activity.getLongitude());
                    }

                    return Suggestion.builder()
                            .id(UUID.randomUUID().toString())
                            .userId(userId)
                            .activityId(activity.getId())
                            .triggerType(triggerType)
                            .triggerData(triggerData != null ? triggerData : "{}")
                            .message(generateMessageWithContext(activity, triggerType, dist, temp, condition))
                            .expiresAt(LocalDateTime.now().plusHours(24))
                            .build();
                })
                .toList();

        return suggestionRepository.saveAll(suggestions);
    }

    private boolean matchesTrigger(Activity activity, String triggerType, UserPreference prefs) {
        String category = activity.getCategory().toLowerCase();
        return switch (triggerType.toLowerCase()) {
            case "weather_sunny" -> category.equals("nature") || category.equals("sport") || category.equals("beach");
            case "weather_rainy" -> category.equals("culture") || category.equals("museum") || category.equals("shopping") || category.equals("food") || category.equals("restaurant");
            case "morning" -> category.equals("nature") || category.equals("sport") || category.equals("food");
            case "evening" -> category.equals("restaurant") || category.equals("nightlife") || category.equals("culture");
            case "weekend" -> true;
            case "nearby" -> true;
            default -> true;
        };
    }

    private String generateMessageWithContext(Activity activity, String triggerType, Double distanceKm, Double temp, String condition) {
        String tempStr = (temp != null) ? String.format(" (%.0f°C)", temp) : "";
        String condStr = (condition != null && !condition.isBlank()) ? " [" + condition + "]" : "";

        return switch (triggerType.toLowerCase()) {
            case "weather_sunny" -> "☀️ Beau temps ensoleillé" + tempStr + " ! Profitez-en pour découvrir " + activity.getName();
            case "weather_rainy" -> "🌧️ Temps pluvieux" + tempStr + " — visitez " + activity.getName() + " bien à l'abri";
            case "morning" -> "🌅 Bon matin ! Commencez votre journée par " + activity.getName();
            case "evening" -> "🌆 Ce soir, profitez de " + activity.getName();
            case "weekend" -> "🎉 Ce weekend : " + activity.getName();
            case "nearby" -> (distanceKm != null)
                    ? String.format("📍 À seulement %.1f km de vous : %s", distanceKm, activity.getName())
                    : "📍 À proximité : " + activity.getName();
            default -> "💡 Suggestion : " + activity.getName();
        };
    }

    private Double extractDouble(String json, String key) {
        if (json == null) return null;
        try {
            // Simple robust regex extraction to avoid heavy JSON parser dependency
            var pattern = java.util.regex.Pattern.compile("\"" + key + "\"\\s*:\\s*([0-9.]+)");
            var matcher = pattern.matcher(json);
            if (matcher.find()) {
                return Double.parseDouble(matcher.group(1));
            }
        } catch (Exception ignored) {}
        return null;
    }

    private String extractString(String json, String key) {
        if (json == null) return null;
        try {
            var pattern = java.util.regex.Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]+)\"");
            var matcher = pattern.matcher(json);
            if (matcher.find()) {
                return matcher.group(1);
            }
        } catch (Exception ignored) {}
        return null;
    }
}
