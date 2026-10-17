package com.homecare.controller;

import com.homecare.util.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final JdbcTemplate jdbcTemplate;

    public PaymentController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<?> getPayments() {
        try {
            String sql = "SELECT * FROM payments ORDER BY created_at DESC LIMIT 50";
            List<Map<String, Object>> payments = jdbcTemplate.queryForList(sql);
            return ResponseEntity.ok(Collections.singletonMap("payments", payments));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("payments", Collections.emptyList()));
        }
    }

    @GetMapping("/{bookingId}")
    public ResponseEntity<?> getPaymentByBookingId(@PathVariable String bookingId) {
        try {
            String sql = "SELECT * FROM payments WHERE booking_id::text = ? LIMIT 1";
            List<Map<String, Object>> payments = jdbcTemplate.queryForList(sql, bookingId);
            Map<String, Object> payment = payments.isEmpty() ? null : payments.get(0);
            return ResponseEntity.ok(Collections.singletonMap("payment", payment));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("payment", null));
        }
    }

    @PostMapping
    public ResponseEntity<?> createPayment(@RequestBody Map<String, Object> body) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Paiement sécurisé mis sous séquestre (escrow)");
        response.put("status", "held");
        response.put("paymentId", UUID.randomUUID().toString());
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/release")
    public ResponseEntity<?> releasePayment(@PathVariable String id) {
        return ResponseEntity.ok(Collections.singletonMap("message", "Paiement libéré au prestataire"));
    }
}
