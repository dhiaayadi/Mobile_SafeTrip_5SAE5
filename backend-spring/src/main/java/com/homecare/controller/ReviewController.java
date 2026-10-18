package com.homecare.controller;

import com.homecare.model.Review;
import com.homecare.service.ReviewService;
import com.homecare.util.SecurityUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.*;

/**
 * Contrôleur REST pour la gestion dynamique des avis et évaluations client :
 * - Consultation certifiée des données de la réservation pour le formulaire d'avis
 * - Soumission sécurisée de l'évaluation avec photos (multipart/form-data)
 * - Consultation des avis rédigés par le client connecté ("Mes avis")
 */
@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private static final Logger log = LoggerFactory.getLogger(ReviewController.class);
    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    /**
     * GET /api/reviews/booking/{ref}
     * Récupère le récapitulatif certifié de la réservation pour la page /review/:ref.
     */
    @GetMapping("/booking/{ref}")
    public ResponseEntity<?> getBookingReviewInfo(@PathVariable String ref) {
        UUID currentUserId = SecurityUtils.getCurrentUserId();
        try {
            Map<String, Object> info = reviewService.getBookingReviewInfo(ref, currentUserId);
            return ResponseEntity.ok(info);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Erreur lors de la récupération des informations pour l'avis : {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors du chargement des données : " + e.getMessage()));
        }
    }

    /**
     * POST /api/reviews (Multipart Form Data)
     * Soumission d'un avis client avec notes détaillées, commentaire et photos jointes (max 5).
     */
    @PostMapping(consumes = { MediaType.MULTIPART_FORM_DATA_VALUE })
    public ResponseEntity<?> createReviewMultipart(
            @RequestParam("bookingRef") String bookingRef,
            @RequestParam(value = "rating", defaultValue = "5") int rating,
            @RequestParam(value = "punctualityRating", defaultValue = "5") int punctualityRating,
            @RequestParam(value = "qualityRating", defaultValue = "5") int qualityRating,
            @RequestParam(value = "friendlinessRating", defaultValue = "5") int friendlinessRating,
            @RequestParam(value = "comment", defaultValue = "") String comment,
            @RequestParam(value = "recommend", defaultValue = "true") boolean recommend,
            @RequestParam(value = "photos", required = false) List<MultipartFile> photos
    ) {
        UUID currentUserId = SecurityUtils.getCurrentUserId();

        try {
            Review review = reviewService.createReview(
                    bookingRef,
                    currentUserId,
                    rating,
                    punctualityRating,
                    qualityRating,
                    friendlinessRating,
                    comment,
                    recommend,
                    photos
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(review);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            log.error("Erreur inattendue lors de la publication de l'avis : {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de l'enregistrement de l'avis : " + e.getMessage()));
        }
    }

    /**
     * POST /api/reviews (JSON fallback)
     */
    @PostMapping(consumes = { MediaType.APPLICATION_JSON_VALUE })
    public ResponseEntity<?> createReviewJson(@RequestBody Map<String, Object> body) {
        String bookingRef = (String) body.get("bookingRef");
        if (bookingRef == null) bookingRef = (String) body.get("reference");
        if (bookingRef == null) bookingRef = (String) body.get("bookingId");

        int rating = body.get("rating") != null ? Integer.parseInt(body.get("rating").toString()) : 5;
        int punctuality = body.get("punctualityRating") != null ? Integer.parseInt(body.get("punctualityRating").toString()) : rating;
        int quality = body.get("qualityRating") != null ? Integer.parseInt(body.get("qualityRating").toString()) : rating;
        int friendliness = body.get("friendlinessRating") != null ? Integer.parseInt(body.get("friendlinessRating").toString()) : rating;
        String comment = body.get("comment") != null ? body.get("comment").toString() : "";
        boolean recommend = body.get("recommend") == null || Boolean.parseBoolean(body.get("recommend").toString());

        UUID currentUserId = SecurityUtils.getCurrentUserId();

        try {
            Review review = reviewService.createReview(
                    bookingRef,
                    currentUserId,
                    rating,
                    punctuality,
                    quality,
                    friendliness,
                    comment,
                    recommend,
                    Collections.emptyList()
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(review);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de l'enregistrement de l'avis : " + e.getMessage()));
        }
    }

    /**
     * GET /api/reviews/mine
     * Récupère la liste des avis publiés par le client connecté.
     */
    @GetMapping("/mine")
    public ResponseEntity<?> getMyReviews() {
        UUID currentUserId = SecurityUtils.getCurrentUserId();
        if (currentUserId == null) {
            // En mode dev si aucun token n'est transmis, on renvoie les avis du client principal
            try {
                return ResponseEntity.ok(reviewService.getClientReviews(UUID.fromString("f41e8f1a-32ab-4cc7-b798-57914f06c6cd")));
            } catch (Exception ignored) {
                return ResponseEntity.ok(Collections.emptyList());
            }
        }

        List<Map<String, Object>> myReviews = reviewService.getClientReviews(currentUserId);
        return ResponseEntity.ok(myReviews);
    }

    /**
     * GET /api/reviews
     * Récupère les avis pour un prestataire ou tous les avis (compatibilité existante).
     */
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
}
