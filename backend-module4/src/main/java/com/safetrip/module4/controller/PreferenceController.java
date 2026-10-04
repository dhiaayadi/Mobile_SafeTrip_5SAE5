package com.safetrip.module4.controller;

import com.safetrip.module4.entity.UserPreference;
import com.safetrip.module4.service.PreferenceService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/module4/preferences")
public class PreferenceController {

    private final PreferenceService preferenceService;

    public PreferenceController(PreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getPreferences(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        UserPreference prefs = preferenceService.getPreferences(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "preferences", prefs
        ));
    }

    @PutMapping
    public ResponseEntity<Map<String, Object>> updatePreferences(
            Authentication auth,
            @RequestBody UserPreference preferences) {
        String userId = auth.getPrincipal().toString();
        UserPreference saved = preferenceService.savePreferences(userId, preferences);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Préférences mises à jour",
                "preferences", saved
        ));
    }
}
