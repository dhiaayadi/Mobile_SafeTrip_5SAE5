package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Recommendation;
import com.safetrip.module4.service.RecommendationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/recommendations")
public class RecommendationController {

    private final RecommendationService recommendationService;

    public RecommendationController(RecommendationService recommendationService) {
        this.recommendationService = recommendationService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getRecommendations(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Recommendation> recommendations = recommendationService.getRecommendations(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "recommendations", recommendations,
                "count", recommendations.size()
        ));
    }

    @PostMapping("/refresh")
    public ResponseEntity<Map<String, Object>> refreshRecommendations(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Recommendation> recommendations = recommendationService.refreshRecommendations(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Recommandations rafraîchies",
                "recommendations", recommendations,
                "count", recommendations.size()
        ));
    }

    @PutMapping("/{id}/seen")
    public ResponseEntity<Map<String, Object>> markAsSeen(@PathVariable String id) {
        Recommendation rec = recommendationService.markAsSeen(id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "recommendation", rec
        ));
    }
}
