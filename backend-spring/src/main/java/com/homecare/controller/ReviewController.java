package com.homecare.controller;

import com.homecare.service.ReviewService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public ResponseEntity<?> getReviews(@RequestParam(required = false) UUID providerId) {
        if (providerId == null) {
            String role = SecurityUtils.getCurrentUserRole();
            if ("prestataire".equalsIgnoreCase(role) || "provider".equalsIgnoreCase(role)) {
                providerId = SecurityUtils.getCurrentUserId();
            }
        }

        List<Map<String, Object>> reviews = reviewService.getReviews(providerId);
        return ResponseEntity.ok(Collections.singletonMap("reviews", reviews));
    }

    @PostMapping
    public ResponseEntity<?> createReview(@RequestBody Map<String, Object> body) {
        UUID clientId = SecurityUtils.getCurrentUserId();
        if (clientId == null && body.containsKey("clientId")) {
            try { clientId = UUID.fromString(String.valueOf(body.get("clientId"))); } catch (Exception ignored) {}
        }

        UUID bookingId = null;
        if (body.containsKey("bookingId")) {
            try { bookingId = UUID.fromString(String.valueOf(body.get("bookingId"))); } catch (Exception ignored) {}
        }

        UUID providerId = null;
        if (body.containsKey("providerId")) {
            try { providerId = UUID.fromString(String.valueOf(body.get("providerId"))); } catch (Exception ignored) {}
        }

        int rating = 5;
        if (body.containsKey("rating")) {
            try { rating = Integer.parseInt(String.valueOf(body.get("rating"))); } catch (Exception ignored) {}
        }

        String comment = body.containsKey("comment") ? String.valueOf(body.get("comment")) : "";

        reviewService.createReview(bookingId, clientId, providerId, rating, comment);
        return ResponseEntity.ok(Collections.singletonMap("message", "Avis publié avec succès"));
    }
}
