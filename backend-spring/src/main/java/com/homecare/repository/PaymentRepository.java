package com.homecare.repository;

import com.homecare.model.Payment;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * Repository gérant la table payments.
 */
@Repository
public class PaymentRepository {

    private final JdbcTemplate jdbcTemplate;

    public PaymentRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Payment> rowMapper = (ResultSet rs, int rowNum) -> {
        Payment p = new Payment();
        p.setId((UUID) rs.getObject("id"));
        p.setBookingId((UUID) rs.getObject("booking_id"));
        p.setAmount(rs.getBigDecimal("amount"));
        p.setCommission(rs.getBigDecimal("commission"));
        p.setProviderAmount(rs.getBigDecimal("provider_amount"));
        p.setStatus(rs.getString("status"));
        p.setMethod(rs.getString("method"));
        p.setStripePaymentIntentId(rs.getString("stripe_payment_intent_id"));
        p.setCarteMarque(rs.getString("carte_marque"));
        p.setLast4(rs.getString("last4"));
        p.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        p.setUpdatedAt(rs.getObject("updated_at", OffsetDateTime.class));
        return p;
    };

    public Payment save(Payment p) {
        if (p.getId() == null) {
            p.setId(UUID.randomUUID());
        }
        String sql = """
            INSERT INTO payments (
                id, booking_id, amount, commission, provider_amount,
                status, method, stripe_payment_intent_id, carte_marque, last4,
                created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?,
                ?::payment_status, 'card'::payment_method, ?, ?, ?,
                NOW(), NOW()
            )
        """;
        jdbcTemplate.update(
                sql,
                p.getId(),
                p.getBookingId(),
                p.getAmount(),
                p.getCommission(),
                p.getProviderAmount(),
                p.getStatus() != null ? p.getStatus() : "pending",
                p.getStripePaymentIntentId(),
                p.getCarteMarque(),
                p.getLast4()
        );
        return p;
    }

    public Optional<Payment> findById(UUID id) {
        String sql = "SELECT * FROM payments WHERE id = ?";
        try {
            return Optional.ofNullable(jdbcTemplate.queryForObject(sql, rowMapper, id));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public Optional<Payment> findByBookingId(UUID bookingId) {
        String sql = "SELECT * FROM payments WHERE booking_id = ? ORDER BY created_at DESC LIMIT 1";
        try {
            return Optional.ofNullable(jdbcTemplate.queryForObject(sql, rowMapper, bookingId));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public Optional<Payment> findActiveByBookingId(UUID bookingId) {
        String sql = "SELECT * FROM payments WHERE booking_id = ? AND status IN ('pending'::payment_status, 'held'::payment_status) LIMIT 1";
        try {
            return Optional.ofNullable(jdbcTemplate.queryForObject(sql, rowMapper, bookingId));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public Optional<Payment> findByStripePaymentIntentId(String stripePaymentIntentId) {
        String sql = "SELECT * FROM payments WHERE stripe_payment_intent_id = ? LIMIT 1";
        try {
            return Optional.ofNullable(jdbcTemplate.queryForObject(sql, rowMapper, stripePaymentIntentId));
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public void updateStatus(UUID paymentId, String status) {
        String sql = "UPDATE payments SET status = ?::payment_status, updated_at = NOW() WHERE id = ?";
        jdbcTemplate.update(sql, status, paymentId);
    }

    public void updateHeldDetails(UUID paymentId, String carteMarque, String last4) {
        String sql = """
            UPDATE payments 
            SET status = 'held'::payment_status, carte_marque = ?, last4 = ?, updated_at = NOW() 
            WHERE id = ?
        """;
        jdbcTemplate.update(sql, carteMarque, last4, paymentId);
    }

    public void updateReleaseDetails(UUID paymentId, java.math.BigDecimal commission, java.math.BigDecimal providerAmount) {
        String sql = """
            UPDATE payments 
            SET status = 'released'::payment_status, commission = ?, provider_amount = ?, updated_at = NOW() 
            WHERE id = ?
        """;
        jdbcTemplate.update(sql, commission, providerAmount, paymentId);
    }

    public List<Payment> findAll(int limit) {
        String sql = "SELECT * FROM payments ORDER BY created_at DESC LIMIT ?";
        return jdbcTemplate.query(sql, rowMapper, limit);
    }
}
