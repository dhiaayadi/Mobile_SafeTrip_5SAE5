package com.homecare.repository;

import com.homecare.model.Review;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository pour l'accès aux avis et aux photos associées en base PostgreSQL.
 */
@Repository
public class ReviewRepository {

    private final JdbcTemplate jdbcTemplate;

    public ReviewRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Review> reviewRowMapper = (ResultSet rs, int rowNum) -> {
        Review r = new Review();
        r.setId((UUID) rs.getObject("id"));
        r.setBookingId((UUID) rs.getObject("booking_id"));
        r.setClientId((UUID) rs.getObject("client_id"));
        r.setProviderId((UUID) rs.getObject("provider_id"));
        r.setRating((Integer) rs.getObject("rating"));
        r.setPunctualityRating((Integer) rs.getObject("punctuality_rating"));
        r.setQualityRating((Integer) rs.getObject("quality_rating"));
        r.setFriendlinessRating((Integer) rs.getObject("friendliness_rating"));
        r.setComment(rs.getString("comment"));
        r.setRecommend((Boolean) rs.getObject("recommend"));
        r.setServiceCategory(rs.getString("service_category"));
        r.setAuthorName(rs.getString("author_name"));
        r.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        return r;
    };

    /**
     * Charge les URLs des photos pour un avis donné.
     */
    public List<String> findPhotosByReviewId(UUID reviewId) {
        String sql = "SELECT photo_url FROM review_photos WHERE review_id = ? ORDER BY created_at ASC";
        try {
            return jdbcTemplate.queryForList(sql, String.class, reviewId);
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    /**
     * Recherche un avis existant par son identifiant de réservation (unicité).
     */
    public Optional<Review> findByBookingId(UUID bookingId) {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            WHERE r.booking_id = ?
        """;
        try {
            Review r = jdbcTemplate.queryForObject(sql, reviewRowMapper, bookingId);
            if (r != null) {
                r.setPhotos(findPhotosByReviewId(r.getId()));
            }
            return Optional.ofNullable(r);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    /**
     * Recherche tous les avis déposés par un client donné (pour "Mes avis").
     */
    public List<Review> findByClientId(UUID clientId) {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            WHERE r.client_id = ?
            ORDER BY r.created_at DESC
        """;
        List<Review> list = jdbcTemplate.query(sql, reviewRowMapper, clientId);
        for (Review r : list) {
            r.setPhotos(findPhotosByReviewId(r.getId()));
        }
        return list;
    }

    public List<Review> findByProviderId(UUID providerId) {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            WHERE r.provider_id = ?
            ORDER BY r.created_at DESC
        """;
        List<Review> list = jdbcTemplate.query(sql, reviewRowMapper, providerId);
        for (Review r : list) {
            r.setPhotos(findPhotosByReviewId(r.getId()));
        }
        return list;
    }

    public List<Review> findAll() {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            ORDER BY r.created_at DESC
        """;
        List<Review> list = jdbcTemplate.query(sql, reviewRowMapper);
        for (Review r : list) {
            r.setPhotos(findPhotosByReviewId(r.getId()));
        }
        return list;
    }

    public double getAvgRating() {
        String sql = "SELECT COALESCE(AVG(rating), 0) FROM reviews";
        Double avg = jdbcTemplate.queryForObject(sql, Double.class);
        return avg != null ? Math.round(avg * 10.0) / 10.0 : 5.0;
    }

    /**
     * Enregistre un avis complet avec sous-critères, recommandation et photos associées,
     * puis recalcule automatiquement la note moyenne et le nombre d'avis du prestataire.
     */
    public Review save(Review review, List<String> photoUrls) {
        if (review.getId() == null) {
            review.setId(UUID.randomUUID());
        }

        String sql = """
            INSERT INTO reviews (
                id, booking_id, client_id, provider_id, rating,
                punctuality_rating, quality_rating, friendliness_rating,
                comment, recommend, service_category, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        """;

        jdbcTemplate.update(
                sql,
                review.getId(),
                review.getBookingId(),
                review.getClientId(),
                review.getProviderId(),
                review.getRating(),
                review.getPunctualityRating(),
                review.getQualityRating(),
                review.getFriendlinessRating(),
                review.getComment(),
                review.getRecommend() != null ? review.getRecommend() : true,
                review.getServiceCategory()
        );

        if (photoUrls != null && !photoUrls.isEmpty()) {
            String photoSql = "INSERT INTO review_photos (id, review_id, photo_url, created_at) VALUES (gen_random_uuid(), ?, ?, NOW())";
            for (String url : photoUrls) {
                jdbcTemplate.update(photoSql, review.getId(), url);
            }
            review.setPhotos(photoUrls);
        }

        // Recalcul automatique de la note moyenne et du nombre d'avis du prestataire
        if (review.getProviderId() != null) {
            updateProviderStats(review.getProviderId());
        }

        return review;
    }

    public void updateProviderStats(UUID providerId) {
        String updateProvider = """
            UPDATE providers SET
                rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE provider_id = ?), 5.0),
                reviews_count = (SELECT COUNT(*) FROM reviews WHERE provider_id = ?),
                updated_at = NOW()
            WHERE id = ?
        """;
        jdbcTemplate.update(updateProvider, providerId, providerId, providerId);
    }

    /**
     * Méthode de secours pour compatibilité existante.
     */
    public void save(UUID bookingId, UUID clientId, UUID providerId, int rating, String comment) {
        Review r = new Review();
        r.setBookingId(bookingId);
        r.setClientId(clientId);
        r.setProviderId(providerId);
        r.setRating(rating);
        r.setPunctualityRating(rating);
        r.setQualityRating(rating);
        r.setFriendlinessRating(rating);
        r.setComment(comment);
        r.setRecommend(true);
        save(r, new ArrayList<>());
    }
}
