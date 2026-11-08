package com.safetrip.controller;

import com.safetrip.model.Review;
import com.safetrip.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Tag(name = "Avis & Retours de Sécurité", description = "Gestion des évaluations et signalements sécurité des voyageurs")
public class ReviewController {

    private final ReviewService reviewService;

    @Autowired
    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping("/api/places/{placeId}/reviews")
    @Operation(summary = "Obtenir tous les avis d'un lieu donné")
    public ResponseEntity<List<Review>> getReviewsForPlace(@PathVariable Long placeId) {
        return ResponseEntity.ok(reviewService.getReviewsByPlaceId(placeId));
    }

    @PostMapping("/api/places/{placeId}/reviews")
    @Operation(summary = "Ajouter un nouvel avis pour un lieu (met à jour la note moyenne du lieu)")
    public ResponseEntity<Review> addReviewToPlace(@PathVariable Long placeId, @RequestBody Review review) {
        Review created = reviewService.addReview(placeId, review);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/api/reviews")
    @Operation(summary = "Obtenir la liste globale de tous les avis")
    public ResponseEntity<List<Review>> getAllReviews() {
        return ResponseEntity.ok(reviewService.getAllReviews());
    }
}
