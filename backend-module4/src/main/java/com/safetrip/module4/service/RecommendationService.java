package com.safetrip.module4.service;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.entity.Recommendation;
import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.repository.ActivityRepository;
import com.safetrip.module4.repository.RecommendationRepository;
import com.safetrip.module4.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class RecommendationService {

    private final RecommendationRepository recommendationRepository;
    private final ActivityRepository activityRepository;
    private final UserPreferenceRepository preferenceRepository;

    public RecommendationService(RecommendationRepository recommendationRepository,
                                  ActivityRepository activityRepository,
                                  UserPreferenceRepository preferenceRepository) {
        this.recommendationRepository = recommendationRepository;
        this.activityRepository = activityRepository;
        this.preferenceRepository = preferenceRepository;
    }

    public List<Recommendation> getRecommendations(String userId) {
        return recommendationRepository.findByUserIdOrderByScoreDesc(userId);
    }

    public Optional<Recommendation> getRecommendation(String id) {
        return recommendationRepository.findById(id);
    }

    public Recommendation markAsSeen(String id) {
        Recommendation rec = recommendationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Recommendation not found"));
        rec.setIsSeen(1);
        return recommendationRepository.save(rec);
    }

    @Transactional
    public List<Recommendation> refreshRecommendations(String userId) {
        // Delete old recommendations
        recommendationRepository.deleteByUserId(userId);

        // Get user preferences
        UserPreference prefs = preferenceRepository.findByUserId(userId)
                .orElse(UserPreference.builder().userId(userId).build());

        // Get all activities
        List<Activity> activities = activityRepository.findAll();

        // Generate recommendations based on preferences
        List<Recommendation> recommendations = activities.stream()
                .map(activity -> {
                    double score = calculateScore(activity, prefs);
                    String reason = generateReason(activity, prefs);

                    return Recommendation.builder()
                            .id(UUID.randomUUID().toString())
                            .userId(userId)
                            .activityId(activity.getId())
                            .score(score)
                            .reason(reason)
                            .contextType("preference")
                            .build();
                })
                .filter(r -> r.getScore() > 0.3) // Only recommend if score > 30%
                .sorted((a, b) -> Double.compare(b.getScore(), a.getScore()))
                .limit(20) // Max 20 recommendations
                .toList();

        return recommendationRepository.saveAll(recommendations);
    }

    /**
     * Calculate a relevance score (0.0 to 1.0) for an activity based on user preferences.
     * This is a simple scoring algorithm that can be enhanced with ML later.
     */
    private double calculateScore(Activity activity, UserPreference prefs) {
        double score = 0.5; // Base score

        // Match by interests
        String interests = prefs.getInterests().toLowerCase();
        String category = activity.getCategory().toLowerCase();
        String tags = activity.getTags().toLowerCase();

        if (interests.contains(category)) {
            score += 0.2;
        }

        // Match by travel style
        String style = prefs.getTravelStyle().toLowerCase();
        if ((style.equals("adventure") && (category.equals("sport") || category.equals("nature"))) ||
            (style.equals("cultural") && category.equals("culture")) ||
            (style.equals("relax") && category.equals("nature")) ||
            (style.equals("family") && !category.equals("nightlife"))) {
            score += 0.15;
        }

        // Boost highly rated activities
        if (activity.getAverageRating() != null && activity.getAverageRating() > 4.0) {
            score += 0.1;
        }

        // Add some variety with a small random factor
        score += Math.random() * 0.05;

        return Math.min(score, 1.0);
    }

    private String generateReason(Activity activity, UserPreference prefs) {
        String style = prefs.getTravelStyle();
        String category = activity.getCategory();

        if (style != null && category != null) {
            return String.format("Recommandé car vous aimez le style %s et cette activité est dans la catégorie %s", style, category);
        }
        return "Recommandé en fonction de vos préférences";
    }
}
