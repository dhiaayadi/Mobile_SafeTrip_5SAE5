package com.homecare.repository;

import com.homecare.model.Provider;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public class ProviderRepository {

    private final JdbcTemplate jdbcTemplate;

    public ProviderRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Provider> providerRowMapper = (ResultSet rs, int rowNum) -> {
        Provider p = new Provider();
        p.setId((UUID) rs.getObject("id"));
        p.setFirstName(rs.getString("first_name"));
        p.setLastName(rs.getString("last_name"));
        p.setEmail(rs.getString("email"));
        p.setPhone(rs.getString("phone"));
        p.setAvatarUrl(rs.getString("avatar_url"));
        p.setIsVerified(rs.getBoolean("is_verified"));
        p.setBusinessName(rs.getString("business_name"));
        p.setTitle(rs.getString("title"));
        p.setBio(rs.getString("bio"));
        p.setHourlyRate(rs.getBigDecimal("hourly_rate"));
        p.setRating(rs.getBigDecimal("rating"));
        p.setReviewsCount(rs.getInt("reviews_count"));
        p.setCompletedJobs(rs.getInt("completed_jobs"));
        p.setStatus(rs.getString("status"));
        p.setLocationCity(rs.getString("location_city"));
        p.setSpecialty(rs.getString("specialty"));
        return p;
    };

    public List<Provider> findAllVerified() {
        String sql = """
            SELECT p.*, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.is_verified
            FROM providers p
            JOIN users u ON p.id = u.id
            WHERE p.status = 'verified'
            ORDER BY p.rating DESC, p.completed_jobs DESC
        """;
        return jdbcTemplate.query(sql, providerRowMapper);
    }

    public Optional<Provider> findById(UUID id) {
        String sql = """
            SELECT p.*, u.first_name, u.last_name, u.email, u.phone, u.avatar_url, u.is_verified
            FROM providers p
            JOIN users u ON p.id = u.id
            WHERE p.id = ?
        """;
        try {
            Provider p = jdbcTemplate.queryForObject(sql, providerRowMapper, id);
            return Optional.ofNullable(p);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public void save(Provider provider) {
        String sql = """
            INSERT INTO providers (
                id, business_name, title, bio, hourly_rate, rating,
                reviews_count, completed_jobs, status, location_city, specialty,
                created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?,
                ?, ?, ?::provider_status, ?, ?,
                NOW(), NOW()
            )
        """;

        jdbcTemplate.update(
                sql,
                provider.getId(),
                provider.getBusinessName(),
                provider.getTitle() != null ? provider.getTitle() : "Artisan Professionnel",
                provider.getBio(),
                provider.getHourlyRate() != null ? provider.getHourlyRate() : 50.0,
                provider.getRating() != null ? provider.getRating() : 5.0,
                provider.getReviewsCount() != null ? provider.getReviewsCount() : 0,
                provider.getCompletedJobs() != null ? provider.getCompletedJobs() : 0,
                provider.getStatus() != null ? provider.getStatus() : "verified",
                provider.getLocationCity() != null ? provider.getLocationCity() : "Paris",
                provider.getSpecialty() != null ? provider.getSpecialty() : "Plomberie"
        );
    }

    public int countVerified() {
        String sql = "SELECT COUNT(*) FROM providers WHERE status = 'verified'";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class);
        return count != null ? count : 0;
    }

    public int updateBio(UUID id, String bio, String title) {
        String sql = "UPDATE providers SET bio = ?, title = COALESCE(?, title), updated_at = NOW() WHERE id = ?";
        return jdbcTemplate.update(sql, bio, title, id);
    }
}
