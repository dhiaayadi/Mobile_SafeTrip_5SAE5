package com.safetrip.module4.service;

import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.repository.UserPreferenceRepository;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class PreferenceService {

    private final UserPreferenceRepository repository;

    public PreferenceService(UserPreferenceRepository repository) {
        this.repository = repository;
    }

    public UserPreference getPreferences(String userId) {
        return repository.findByUserId(userId)
                .orElse(UserPreference.builder()
                        .id(UUID.randomUUID().toString())
                        .userId(userId)
                        .build());
    }

    public UserPreference savePreferences(String userId, UserPreference preferences) {
        UserPreference existing = repository.findByUserId(userId).orElse(null);

        if (existing != null) {
            existing.setTravelStyle(preferences.getTravelStyle());
            existing.setBudgetRange(preferences.getBudgetRange());
            existing.setPreferredClimate(preferences.getPreferredClimate());
            existing.setDietaryRestrictions(preferences.getDietaryRestrictions());
            existing.setInterests(preferences.getInterests());
            existing.setPreferredLanguages(preferences.getPreferredLanguages());
            existing.setAccessibilityNeeds(preferences.getAccessibilityNeeds());
            return repository.save(existing);
        } else {
            preferences.setId(UUID.randomUUID().toString());
            preferences.setUserId(userId);
            return repository.save(preferences);
        }
    }
}
