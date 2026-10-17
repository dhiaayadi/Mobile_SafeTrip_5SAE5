package com.homecare.controller;

import com.homecare.util.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final JdbcTemplate jdbcTemplate;

    public NotificationController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<?> getNotifications() {
        UUID userId = SecurityUtils.getCurrentUserId();
        try {
            String sql = (userId != null)
                    ? "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50"
                    : "SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50";

            List<Map<String, Object>> list = (userId != null)
                    ? jdbcTemplate.queryForList(sql, userId)
                    : jdbcTemplate.queryForList(sql);

            return ResponseEntity.ok(Collections.singletonMap("notifications", list));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("notifications", Collections.emptyList()));
        }
    }

    @GetMapping("/unread-count")
    public ResponseEntity<?> getUnreadCount() {
        UUID userId = SecurityUtils.getCurrentUserId();
        try {
            String sql = (userId != null)
                    ? "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = false"
                    : "SELECT COUNT(*) FROM notifications WHERE is_read = false";
            Integer count = (userId != null)
                    ? jdbcTemplate.queryForObject(sql, Integer.class, userId)
                    : jdbcTemplate.queryForObject(sql, Integer.class);
            return ResponseEntity.ok(Collections.singletonMap("unreadCount", count != null ? count : 0));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("unreadCount", 0));
        }
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markAsRead(@PathVariable UUID id) {
        try {
            jdbcTemplate.update("UPDATE notifications SET is_read = true WHERE id = ?", id);
        } catch (Exception ignored) {}
        return ResponseEntity.ok(Collections.singletonMap("message", "Notification marquée comme lue"));
    }

    @PutMapping("/read-all")
    public ResponseEntity<?> markAllAsRead() {
        UUID userId = SecurityUtils.getCurrentUserId();
        try {
            if (userId != null) {
                jdbcTemplate.update("UPDATE notifications SET is_read = true WHERE user_id = ?", userId);
            }
        } catch (Exception ignored) {}
        return ResponseEntity.ok(Collections.singletonMap("message", "Toutes les notifications marquées comme lues"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteNotification(@PathVariable UUID id) {
        try {
            jdbcTemplate.update("DELETE FROM notifications WHERE id = ?", id);
        } catch (Exception ignored) {}
        return ResponseEntity.ok(Collections.singletonMap("message", "Notification supprimée"));
    }
}
