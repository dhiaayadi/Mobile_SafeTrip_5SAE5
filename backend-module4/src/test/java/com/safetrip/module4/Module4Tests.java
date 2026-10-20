package com.safetrip.module4;

import com.safetrip.module4.entity.Activity;
import com.safetrip.module4.entity.Favorite;
import com.safetrip.module4.entity.TravelJournal;
import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.repository.ActivityRepository;
import com.safetrip.module4.security.JwtUtil;
import com.safetrip.module4.service.ActivityService;
import com.safetrip.module4.service.FavoriteService;
import com.safetrip.module4.service.PreferenceService;
import com.safetrip.module4.service.TravelJournalService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class Module4Tests {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private ActivityService activityService;

    @Autowired
    private ActivityRepository activityRepository;

    @Autowired
    private PreferenceService preferenceService;

    @Autowired
    private FavoriteService favoriteService;

    @Autowired
    private TravelJournalService travelJournalService;

    @Test
    void contextLoads() {
        assertNotNull(activityService);
        assertNotNull(preferenceService);
        assertNotNull(favoriteService);
        assertNotNull(travelJournalService);
    }

    @Test
    void testActivitiesSeeded() {
        List<Activity> activities = activityService.getAllActivities();
        assertFalse(activities.isEmpty(), "Activities should be seeded by DataSeeder");
        assertTrue(activities.size() >= 10, "Should have at least 10 seeded activities");
    }

    @Test
    void testUserPreferences() {
        String testUserId = "test-user-uuid-12345";
        UserPreference prefs = preferenceService.getPreferences(testUserId);
        assertNotNull(prefs);
        assertEquals(testUserId, prefs.getUserId());

        prefs.setTravelStyle("adventure");
        prefs.setBudgetRange("luxury");
        UserPreference updated = preferenceService.savePreferences(testUserId, prefs);
        assertEquals("adventure", updated.getTravelStyle());
        assertEquals("luxury", updated.getBudgetRange());
    }

    @Test
    void testFavoritesFlow() {
        String testUserId = "test-user-fav-999";
        List<Activity> activities = activityService.getAllActivities();
        assertFalse(activities.isEmpty());

        String activityId = activities.get(0).getId();
        Favorite fav = favoriteService.addFavorite(testUserId, activityId, "Must visit");
        assertNotNull(fav);
        assertTrue(favoriteService.isFavorite(testUserId, activityId));

        List<Favorite> userFavs = favoriteService.getFavorites(testUserId);
        assertEquals(1, userFavs.size());

        favoriteService.removeFavorite(testUserId, fav.getId());
        assertFalse(favoriteService.isFavorite(testUserId, activityId));
    }

    @Test
    void testTravelJournalFlow() {
        String testUserId = "test-user-journal-888";
        TravelJournal journal = new TravelJournal();
        journal.setTitle("Trip to Carthage");
        journal.setDestination("Tunis, Tunisia");
        journal.setStatus("planning");

        TravelJournal created = travelJournalService.createJournal(testUserId, journal);
        assertNotNull(created.getId());
        assertEquals("Trip to Carthage", created.getTitle());

        List<TravelJournal> journals = travelJournalService.getJournals(testUserId);
        assertEquals(1, journals.size());

        travelJournalService.deleteJournal(created.getId(), testUserId);
        assertTrue(travelJournalService.getJournals(testUserId).isEmpty());
    }

    @Autowired
    private com.safetrip.module4.service.ItineraryPlannerService itineraryPlannerService;

    @Autowired
    private com.safetrip.module4.service.SuggestionService suggestionService;

    @Test
    void testIntelligentItineraryPlanning() {
        List<Activity> activities = activityService.getAllActivities();
        assertFalse(activities.isEmpty());

        List<String> selectedIds = activities.stream().limit(3).map(Activity::getId).toList();

        com.safetrip.module4.dto.PlanRequest request = com.safetrip.module4.dto.PlanRequest.builder()
                .activityIds(selectedIds)
                .startTime("09:00")
                .endTime("18:00")
                .startLocationName("Hôtel Tunis")
                .startLatitude(36.8065)
                .startLongitude(10.1815)
                .transportMode("car")
                .build();

        com.safetrip.module4.dto.DayPlanResponse plan = itineraryPlannerService.generatePlan(request);
        assertNotNull(plan);
        assertTrue(plan.isSuccess());
        assertEquals("09:00", plan.getDayStartTime());
        assertNotNull(plan.getDayEndTime());
        assertFalse(plan.getSteps().isEmpty());
        assertTrue(plan.getTotalActivitiesPlanned() > 0);
        assertTrue(plan.getTotalDistanceKm() >= 0);
    }

    @Test
    void testSuggestionsWithGpsAndWeatherContext() {
        String testUserId = "test-user-gps-weather";
        String triggerData = "{\"latitude\":36.8065,\"longitude\":10.1815,\"temp\":24.5,\"condition\":\"Ensoleillé\"}";

        List<com.safetrip.module4.entity.Suggestion> suggestions = suggestionService.generateSuggestions(
                testUserId, "nearby", triggerData);
        assertNotNull(suggestions);
        assertFalse(suggestions.isEmpty());

        // Weather rainy trigger
        String rainyData = "{\"temp\":16.0,\"condition\":\"Pluie modérée\"}";
        List<com.safetrip.module4.entity.Suggestion> rainySuggestions = suggestionService.generateSuggestions(
                testUserId, "weather_rainy", rainyData);
        assertNotNull(rainySuggestions);
        assertFalse(rainySuggestions.isEmpty());
        assertTrue(rainySuggestions.get(0).getMessage().contains("16°C") || rainySuggestions.get(0).getMessage().contains("Pluvieux") || rainySuggestions.get(0).getMessage().contains("pluvieux"));
    }
}
