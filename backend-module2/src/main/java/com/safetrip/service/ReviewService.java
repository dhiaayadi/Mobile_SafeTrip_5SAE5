package com.safetrip.service;

import com.safetrip.exception.ResourceNotFoundException;
import com.safetrip.model.Place;
import com.safetrip.model.Review;
import com.safetrip.repository.PlaceRepository;
import com.safetrip.repository.ReviewRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@Transactional
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final PlaceRepository placeRepository;

    @Autowired
    public ReviewService(ReviewRepository reviewRepository, PlaceRepository placeRepository) {
        this.reviewRepository = reviewRepository;
        this.placeRepository = placeRepository;
    }

    public List<Review> getReviewsByPlaceId(Long placeId) {
        if (!placeRepository.existsById(placeId)) {
            throw new ResourceNotFoundException("Lieu non trouvé avec l'id: " + placeId);
        }
        return reviewRepository.findByPlaceIdOrderByCreatedAtDesc(placeId);
    }

    public Review addReview(Long placeId, Review review) {
        Place place = placeRepository.findById(placeId)
                .orElseThrow(() -> new ResourceNotFoundException("Lieu non trouvé avec l'id: " + placeId));

        review.setId(null);
        review.setPlaceId(placeId);
        if (review.getCreatedAt() == null) {
            review.setCreatedAt(LocalDateTime.now());
        }
        if (review.getVisitDate() == null) {
            review.setVisitDate(LocalDateTime.now());
        }

        Review savedReview = reviewRepository.save(review);

        // Recalculer le rating moyen et le nombre total d'avis pour le lieu
        List<Review> allReviews = reviewRepository.findByPlaceIdOrderByCreatedAtDesc(placeId);
        int totalReviews = allReviews.size();
        double sumRating = allReviews.stream().mapToDouble(Review::getRating).sum();
        double avgRating = totalReviews > 0 ? (sumRating / totalReviews) : 5.0;

        place.setReviewsCount(totalReviews);
        place.setRating(Math.round(avgRating * 10.0) / 10.0);
        placeRepository.save(place);

        return savedReview;
    }

    public List<Review> getAllReviews() {
        return reviewRepository.findAll();
    }
}
