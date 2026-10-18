package com.homecare.controller;

import jakarta.annotation.PostConstruct;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final JdbcTemplate jdbcTemplate;

    public CategoryController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @PostConstruct
    public void initCategories() {
        try {
            Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM service_categories", Integer.class);
            if (count != null && count == 0) {
                String insert = """
                    INSERT INTO service_categories (id, name, icon, description, price_start) VALUES
                    (gen_random_uuid(), 'Plomberie', '🔧', 'Dépannage, fuite, chauffe-eau, robinetterie', '35 DT/h'),
                    (gen_random_uuid(), 'Électricité', '⚡', 'Mise aux normes, prises, tableau électrique', '40 DT/h'),
                    (gen_random_uuid(), 'Ménage & Nettoyage', '🧹', 'Ménage régulier, grand nettoyage, vitres', '25 DT/h'),
                    (gen_random_uuid(), 'Peinture & Déco', '🎨', 'Peinture intérieure, retouches, finitions', '30 DT/h'),
                    (gen_random_uuid(), 'Jardinage', '🌿', 'Tonte, taille de haies, entretien espaces verts', '25 DT/h'),
                    (gen_random_uuid(), 'Déménagement', '📦', 'Transport, manutention, emballage cartons', '50 DT/h'),
                    (gen_random_uuid(), 'Bricolage & Montage', '🔨', 'Montage meubles, fixation, petites réparations', '20 DT/h'),
                    (gen_random_uuid(), 'Climatisation & Chauffage', '❄️', 'Entretien clim, recharge gaz, dépannage', '45 DT/h')
                """;
                jdbcTemplate.execute(insert);
            }
        } catch (Exception ignored) {}
    }

    @GetMapping
    public ResponseEntity<?> getCategories() {
        try {
            String sql = "SELECT * FROM service_categories ORDER BY name ASC";
            List<Map<String, Object>> categories = jdbcTemplate.query(sql, (rs, rowNum) -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", rs.getObject("id") != null ? rs.getObject("id").toString() : null);
                map.put("name", rs.getString("name"));
                map.put("icon", rs.getString("icon"));
                map.put("description", rs.getString("description"));
                map.put("priceStart", rs.getString("price_start"));
                return map;
            });
            return ResponseEntity.ok(Collections.singletonMap("categories", categories));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("categories", Collections.emptyList()));
        }
    }
}
