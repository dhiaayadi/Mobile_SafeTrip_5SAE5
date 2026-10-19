package com.homecare.controller;

import com.homecare.service.ProviderService;
import com.homecare.service.ReviewService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/providers")
public class ProviderController {

    private final ProviderService providerService;
    private final ReviewService reviewService;

    public ProviderController(ProviderService providerService, ReviewService reviewService) {
        this.providerService = providerService;
        this.reviewService = reviewService;
    }

    @GetMapping
    public ResponseEntity<?> getProviders(
            @RequestParam(required = false) String specialty,
            @RequestParam(required = false) String city,
            @RequestParam(required = false) Double minRating,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {

        List<Map<String, Object>> providers = providerService.getVerifiedProviders(specialty, city, minRating, search);
        int total = providers.size();
        int offset = Math.max(0, (page - 1) * limit);
        List<Map<String, Object>> paged = providers.stream().skip(offset).limit(limit).toList();

        Map<String, Object> pagination = new HashMap<>();
        pagination.put("page", page);
        pagination.put("limit", limit);
        pagination.put("total", total);
        pagination.put("totalPages", (int) Math.ceil((double) total / limit));

        Map<String, Object> response = new HashMap<>();
        response.put("providers", paged);
        response.put("pagination", pagination);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProviderById(@PathVariable UUID id) {
        Map<String, Object> provider = providerService.getProviderById(id);
        if (provider == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Prestataire non trouvé"));
        }
        return ResponseEntity.ok(Collections.singletonMap("provider", provider));
    }

    @GetMapping("/{id}/reviews")
    public ResponseEntity<?> getProviderReviews(@PathVariable UUID id) {
        List<Map<String, Object>> reviews = reviewService.getReviews(id);
        return ResponseEntity.ok(Collections.singletonMap("reviews", reviews));
    }

    @PutMapping("/{id}/bio")
    public ResponseEntity<?> updateProviderBio(@PathVariable UUID id, @RequestBody Map<String, String> body) {
        String bio = body.get("bio");
        String title = body.get("title");
        boolean updated = providerService.updateProviderBio(id, bio, title);
        if (!updated) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Prestataire non trouvé"));
        }
        Map<String, Object> resp = new HashMap<>();
        resp.put("message", "Bio mise à jour avec succès");
        resp.put("bio", bio != null ? bio : "");
        if (title != null) resp.put("title", title);
        return ResponseEntity.ok(resp);
    }
}
