package com.homecare.service;

import com.homecare.model.Review;
import com.homecare.repository.ReviewRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;

    public ReviewService(ReviewRepository reviewRepository) {
        this.reviewRepository = reviewRepository;
    }

    public List<Map<String, Object>> getReviews(UUID providerId) {
        List<Review> reviews = (providerId != null)
                ? reviewRepository.findByProviderId(providerId)
                : reviewRepository.findAll();

        return reviews.stream().map(r -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", r.getId() != null ? r.getId().toString() : null);
            map.put("bookingId", r.getBookingId() != null ? r.getBookingId().toString() : null);
            map.put("authorName", r.getAuthorName() != null ? r.getAuthorName() : "Client");
            map.put("authorAvatar", null);
            map.put("clientId", r.getClientId() != null ? r.getClientId().toString() : null);
            map.put("providerId", r.getProviderId() != null ? r.getProviderId().toString() : null);
            map.put("rating", r.getRating() != null ? r.getRating() : 5);
            map.put("date", r.getCreatedAt() != null ? r.getCreatedAt().toString() : "");
            map.put("comment", r.getComment());
            map.put("photos", Collections.emptyList());
            map.put("createdAt", r.getCreatedAt() != null ? r.getCreatedAt().toString() : "");
            return map;
        }).collect(Collectors.toList());
    }

    public void createReview(UUID bookingId, UUID clientId, UUID providerId, int rating, String comment) {
        reviewRepository.save(bookingId, clientId, providerId, rating, comment);
    }
}
