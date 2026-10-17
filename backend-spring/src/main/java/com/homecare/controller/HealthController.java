package com.homecare.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/health")
public class HealthController {

    private final JdbcTemplate jdbcTemplate;

    public HealthController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<?> health() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "ok");
        response.put("framework", "Spring Boot 3.2.5");
        response.put("timestamp", Instant.now().toString());

        Map<String, Object> db = new HashMap<>();
        try {
            String dbName = jdbcTemplate.queryForObject("SELECT current_database()", String.class);
            db.put("connected", true);
            db.put("name", dbName);
            db.put("port", 5433);
        } catch (Exception e) {
            db.put("connected", false);
            db.put("error", e.getMessage());
        }
        response.put("database", db);

        return ResponseEntity.ok(response);
    }
}
