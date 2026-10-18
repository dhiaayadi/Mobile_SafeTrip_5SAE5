package com.homecare.repository;

import com.homecare.model.Transaction;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Repository pour l'enregistrement et la lecture des transactions escrow.
 */
@Repository
public class TransactionRepository {

    private final JdbcTemplate jdbcTemplate;

    public TransactionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Transaction> rowMapper = (ResultSet rs, int rowNum) -> {
        Transaction t = new Transaction();
        t.setId((UUID) rs.getObject("id"));
        t.setPaymentId((UUID) rs.getObject("payment_id"));
        t.setBookingId((UUID) rs.getObject("booking_id"));
        t.setType(rs.getString("type"));
        t.setAmount(rs.getBigDecimal("amount"));
        t.setDescription(rs.getString("description"));
        t.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        return t;
    };

    public void save(Transaction t) {
        if (t.getId() == null) {
            t.setId(UUID.randomUUID());
        }
        String sql = """
            INSERT INTO transactions (id, payment_id, booking_id, type, amount, description, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        """;
        jdbcTemplate.update(sql, t.getId(), t.getPaymentId(), t.getBookingId(), t.getType(), t.getAmount(), t.getDescription());
    }

    public List<Transaction> findByPaymentId(UUID paymentId) {
        String sql = "SELECT * FROM transactions WHERE payment_id = ? ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, rowMapper, paymentId);
    }

    public List<Transaction> findByBookingId(UUID bookingId) {
        String sql = "SELECT * FROM transactions WHERE booking_id = ? ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, rowMapper, bookingId);
    }

    public List<Map<String, Object>> findAllEnriched(int limit) {
        String sql = """
            SELECT 
                t.id, t.type, t.amount, t.description, t.created_at,
                p.id as payment_id, p.status as payment_status, p.carte_marque, p.last4, p.stripe_payment_intent_id,
                b.id as booking_id, b.reference_number as booking_ref, b.service_category,
                u_c.first_name as client_first_name, u_c.last_name as client_last_name,
                u_p.first_name as provider_first_name, u_p.last_name as provider_last_name
            FROM transactions t
            LEFT JOIN payments p ON t.payment_id = p.id
            LEFT JOIN bookings b ON t.booking_id = b.id
            LEFT JOIN users u_c ON b.client_id = u_c.id
            LEFT JOIN users u_p ON b.provider_id = u_p.id
            ORDER BY t.created_at DESC
            LIMIT ?
        """;
        return jdbcTemplate.queryForList(sql, limit);
    }
}
