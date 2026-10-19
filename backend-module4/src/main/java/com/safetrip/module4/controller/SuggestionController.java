package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Suggestion;
import com.safetrip.module4.service.SuggestionService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/suggestions")
public class SuggestionController {

    private final SuggestionService suggestionService;

    public SuggestionController(SuggestionService suggestionService) {
        this.suggestionService = suggestionService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getActiveSuggestions(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Suggestion> suggestions = suggestionService.getActiveSuggestions(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "suggestions", suggestions,
                "count", suggestions.size()
        ));
    }

    @GetMapping("/all")
    public ResponseEntity<Map<String, Object>> getAllSuggestions(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Suggestion> suggestions = suggestionService.getAllSuggestions(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "suggestions", suggestions,
                "count", suggestions.size()
        ));
    }

    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generateSuggestions(
            Authentication auth,
            @RequestBody Map<String, String> body) {
        String userId = auth.getPrincipal().toString();
        String triggerType = body.getOrDefault("triggerType", "weekend");
        String triggerData = body.getOrDefault("triggerData", "{}");
        List<Suggestion> suggestions = suggestionService.generateSuggestions(userId, triggerType, triggerData);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Suggestions générées",
                "suggestions", suggestions,
                "count", suggestions.size()
        ));
    }

    @PutMapping("/{id}/dismiss")
    public ResponseEntity<Map<String, Object>> dismissSuggestion(@PathVariable String id) {
        Suggestion suggestion = suggestionService.dismissSuggestion(id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Suggestion fermée",
                "suggestion", suggestion
        ));
    }
}
