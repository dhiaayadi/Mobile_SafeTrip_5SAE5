package com.homecare.repository;

import com.homecare.model.Dispute;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.time.OffsetDateTime;
import java.util.*;

@Repository
public class DisputeRepository {

    private final JdbcTemplate jdbcTemplate;

    public DisputeRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<Dispute> disputeRowMapper = (ResultSet rs, int rowNum) -> {
        Dispute d = new Dispute();
        d.setId((UUID) rs.getObject("id"));
        d.setBookingId((UUID) rs.getObject("booking_id"));
        d.setBookingRef(rs.getString("booking_ref"));
        d.setServiceTitle(rs.getString("service_title"));
        d.setReporterId((UUID) rs.getObject("reporter_id"));
        d.setReporterName(rs.getString("reporter_name"));
        d.setReporterRole(rs.getString("reporter_role"));
        d.setAccusedId((UUID) rs.getObject("accused_id"));
        d.setAccusedName(rs.getString("accused_name"));
        d.setAccusedRole(rs.getString("accused_role"));
        d.setReason(rs.getString("reason"));
        d.setDescription(rs.getString("description"));
        d.setCategory(rs.getString("category"));
        d.setStatus(rs.getString("status"));
        d.setResolution(rs.getString("resolution"));
        d.setAmount(rs.getBigDecimal("amount"));
        d.setDisputedAmount(rs.getBigDecimal("disputed_amount"));
        d.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        d.setUpdatedAt(rs.getObject("updated_at", OffsetDateTime.class));
        d.setResolvedAt(rs.getObject("resolved_at", OffsetDateTime.class));
        return d;
    };

    public List<Dispute> findAll() {
        String sql = "SELECT * FROM disputes ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, disputeRowMapper);
    }

    public List<Dispute> findByReporterId(UUID reporterId) {
        String sql = "SELECT * FROM disputes WHERE reporter_id = ? ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, disputeRowMapper, reporterId);
    }

    public Optional<Dispute> findById(UUID id) {
        String sql = "SELECT * FROM disputes WHERE id = ?";
        try {
            Dispute d = jdbcTemplate.queryForObject(sql, disputeRowMapper, id);
            return Optional.ofNullable(d);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public Dispute save(Dispute dispute) {
        if (dispute.getId() == null) {
            dispute.setId(UUID.randomUUID());
        }

        String sql = """
            INSERT INTO disputes (
                id, booking_id, booking_ref, service_title,
                reporter_id, reporter_name, reporter_role,
                accused_id, accused_name, accused_role,
                reason, description, category,
                amount, disputed_amount, status, created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?,
                ?, ?, ?::user_role,
                ?, ?, ?,
                ?, ?, ?,
                ?, ?, ?::dispute_status, NOW(), NOW()
            )
        """;

        jdbcTemplate.update(
                sql,
                dispute.getId(),
                dispute.getBookingId(),
                dispute.getBookingRef(),
                dispute.getServiceTitle(),
                dispute.getReporterId(),
                dispute.getReporterName(),
                dispute.getReporterRole() != null ? dispute.getReporterRole() : "client",
                dispute.getAccusedId(),
                dispute.getAccusedName(),
                dispute.getAccusedRole(),
                dispute.getReason(),
                dispute.getDescription(),
                dispute.getCategory(),
                dispute.getAmount(),
                dispute.getDisputedAmount(),
                dispute.getStatus() != null ? dispute.getStatus() : "open"
        );

        // Timeline
        jdbcTemplate.update(
                "INSERT INTO dispute_timeline (id, dispute_id, action, performed_by, created_at) VALUES (gen_random_uuid(), ?, 'Réclamation ouverte', ?, NOW())",
                dispute.getId(), dispute.getReporterName()
        );

        return dispute;
    }

    public void resolve(UUID id, String status, String resolution) {
        String sql = "UPDATE disputes SET status = ?::dispute_status, resolution = ?, resolved_at = NOW(), updated_at = NOW() WHERE id = ?";
        jdbcTemplate.update(sql, status, resolution, id);

        jdbcTemplate.update(
                "INSERT INTO dispute_timeline (id, dispute_id, action, performed_by, created_at) VALUES (gen_random_uuid(), ?, ?, 'Admin', NOW())",
                id, "Statut mis à jour: " + status
        );
    }

    public List<Map<String, Object>> getTimeline(UUID disputeId) {
        String sql = "SELECT * FROM dispute_timeline WHERE dispute_id = ? ORDER BY created_at ASC";
        return jdbcTemplate.query(sql, (rs, rowNum) -> {
            Map<String, Object> map = new HashMap<>();
            map.put("date", rs.getObject("created_at") != null ? rs.getObject("created_at").toString() : "");
            map.put("action", rs.getString("action"));
            map.put("by", rs.getString("performed_by"));
            return map;
        }, disputeId);
    }
}
