package com.safetrip.module4.service;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.entity.Suggestion;
import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.repository.ActivityRepository;
import com.safetrip.module4.repository.SuggestionRepository;
import com.safetrip.module4.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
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
     */
    public List<Suggestion> generateSuggestions(String userId, String triggerType, String triggerData) {
        UserPreference prefs = preferenceRepository.findByUserId(userId)
                .orElse(UserPreference.builder().userId(userId).build());

        List<Activity> activities = activityRepository.findAll();

        List<Suggestion> suggestions = activities.stream()
                .filter(activity -> matchesTrigger(activity, triggerType, prefs))
                .limit(5)
                .map(activity -> Suggestion.builder()
                        .id(UUID.randomUUID().toString())
                        .userId(userId)
                        .activityId(activity.getId())
                        .triggerType(triggerType)
                        .triggerData(triggerData != null ? triggerData : "{}")
                        .message(generateMessage(activity, triggerType))
                        .expiresAt(LocalDateTime.now().plusHours(24))
                        .build())
                .toList();

        return suggestionRepository.saveAll(suggestions);
    }

    private boolean matchesTrigger(Activity activity, String triggerType, UserPreference prefs) {
        String category = activity.getCategory().toLowerCase();
        return switch (triggerType.toLowerCase()) {
            case "weather_sunny" -> category.equals("nature") || category.equals("sport") || category.equals("beach");
            case "weather_rainy" -> category.equals("culture") || category.equals("museum") || category.equals("shopping");
            case "morning" -> category.equals("nature") || category.equals("sport") || category.equals("food");
            case "evening" -> category.equals("restaurant") || category.equals("nightlife") || category.equals("culture");
            case "weekend" -> true;
            case "nearby" -> true;
            default -> true;
        };
    }

    private String generateMessage(Activity activity, String triggerType) {
        return switch (triggerType.toLowerCase()) {
            case "weather_sunny" -> "☀️ Il fait beau ! Pourquoi pas " + activity.getName() + " ?";
            case "weather_rainy" -> "🌧️ Il pleut — découvrez " + activity.getName() + " en intérieur";
            case "morning" -> "🌅 Bon matin ! Commencez par " + activity.getName();
            case "evening" -> "🌆 Ce soir, essayez " + activity.getName();
            case "weekend" -> "🎉 Ce weekend : " + activity.getName();
            case "nearby" -> "📍 À proximité : " + activity.getName();
            default -> "💡 Suggestion : " + activity.getName();
        };
    }
}
