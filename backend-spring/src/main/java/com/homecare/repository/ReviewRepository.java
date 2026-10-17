package com.homecare.repository;

import com.homecare.model.Review;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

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
        r.setRating(rs.getInt("rating"));
        r.setComment(rs.getString("comment"));
        r.setAuthorName(rs.getString("author_name"));
        r.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        return r;
    };

    public List<Review> findByProviderId(UUID providerId) {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            WHERE r.provider_id = ?
            ORDER BY r.created_at DESC
        """;
        return jdbcTemplate.query(sql, reviewRowMapper, providerId);
    }

    public List<Review> findAll() {
        String sql = """
            SELECT r.*, u.first_name || ' ' || u.last_name as author_name
            FROM reviews r
            LEFT JOIN users u ON r.client_id = u.id
            ORDER BY r.created_at DESC
        """;
        return jdbcTemplate.query(sql, reviewRowMapper);
    }

    public double getAvgRating() {
        String sql = "SELECT COALESCE(AVG(rating), 0) FROM reviews";
        Double avg = jdbcTemplate.queryForObject(sql, Double.class);
        return avg != null ? Math.round(avg * 10.0) / 10.0 : 5.0;
    }

    public void save(UUID bookingId, UUID clientId, UUID providerId, int rating, String comment) {
        String sql = """
            INSERT INTO reviews (id, booking_id, client_id, provider_id, rating, comment, created_at)
            VALUES (gen_random_uuid(), ?, ?, ?, ?, ?, NOW())
        """;
        jdbcTemplate.update(sql, bookingId, clientId, providerId, rating, comment);

        if (providerId != null) {
            String updateProvider = """
                UPDATE providers SET
                    rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE provider_id = ?),
                    reviews_count = (SELECT COUNT(*) FROM reviews WHERE provider_id = ?),
                    updated_at = NOW()
                WHERE id = ?
            """;
            jdbcTemplate.update(updateProvider, providerId, providerId, providerId);
        }
    }
}
