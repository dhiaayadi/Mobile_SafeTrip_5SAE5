package com.homecare.repository;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Gestion de l'idempotence des événements Stripe Webhooks.
 */
@Repository
public class StripeEventRepository {

    private final JdbcTemplate jdbcTemplate;

    public StripeEventRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public boolean existsByEventId(String eventId) {
        String sql = "SELECT COUNT(*) FROM stripe_event WHERE event_id = ?";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, eventId);
        return count != null && count > 0;
    }

    public void save(String eventId, String type) {
        String sql = "INSERT INTO stripe_event (event_id, type, created_at) VALUES (?, ?, NOW()) ON CONFLICT (event_id) DO NOTHING";
        jdbcTemplate.update(sql, eventId, type);
    }
}
