package com.homecare.controller;

import com.homecare.util.SecurityUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping
public class NotificationController {

    private final JdbcTemplate jdbcTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final Map<String, Map<String, Object>> userPrefs = new ConcurrentHashMap<>();
    private static final List<Map<String, Object>> sampleNotifications = new java.util.concurrent.CopyOnWriteArrayList<>();

    public static void addNotification(Map<String, Object> notif) {
        sampleNotifications.add(0, notif);
    }

    public NotificationController(JdbcTemplate jdbcTemplate, SimpMessagingTemplate messagingTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.messagingTemplate = messagingTemplate;
        if (sampleNotifications.isEmpty()) {
            initSampleNotifications();
        }
    }

    private void initSampleNotifications() {
        Map<String, Object> n1 = new HashMap<>();
        n1.put("id", 1L);
        n1.put("recipientId", 1L);
        n1.put("type", "STATUS_CHANGE");
        n1.put("channel", "IN_APP");
        n1.put("title", "Prestataire en route");
        n1.put("content", "Salma sousou a commencé son trajet vers votre domicile.");
        n1.put("read", false);
        n1.put("isRead", false);
        n1.put("createdAt", LocalDateTime.now().minusMinutes(15).format(DateTimeFormatter.ISO_DATE_TIME));
        sampleNotifications.add(n1);

        Map<String, Object> n2 = new HashMap<>();
        n2.put("id", 2L);
        n2.put("recipientId", 1L);
        n2.put("type", "CHAT_MESSAGE");
        n2.put("channel", "IN_APP");
        n2.put("title", "Nouveau message");
        n2.put("content", "Salma vous a envoyé un message dans le chat.");
        n2.put("read", false);
        n2.put("isRead", false);
        n2.put("createdAt", LocalDateTime.now().minusMinutes(5).format(DateTimeFormatter.ISO_DATE_TIME));
        sampleNotifications.add(n2);

        Map<String, Object> defaultPref = new HashMap<>();
        defaultPref.put("userId", 1L);
        defaultPref.put("pushEnabled", true);
        defaultPref.put("emailEnabled", true);
        defaultPref.put("smsEnabled", true);
        userPrefs.put("1", defaultPref);
    }

    @GetMapping({"/api/notifications", "/api/v1/notifications"})
    public ResponseEntity<?> getNotifications() {
        UUID userId = SecurityUtils.getCurrentUserId();
        try {
            String sql = (userId != null)
                    ? "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50"
                    : "SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50";

            List<Map<String, Object>> list = (userId != null)
                    ? jdbcTemplate.queryForList(sql, userId)
                    : jdbcTemplate.queryForList(sql);

            if (!list.isEmpty()) {
                return ResponseEntity.ok(Collections.singletonMap("notifications", list));
            }
        } catch (Exception ignored) {}

        return ResponseEntity.ok(Collections.singletonMap("notifications", sampleNotifications));
    }

    @GetMapping({"/api/v1/notifications/user/{userId}", "/api/notifications/user/{userId}"})
    public ResponseEntity<?> getForUser(@PathVariable String userId) {
        return ResponseEntity.ok(sampleNotifications);
    }

    @GetMapping({"/api/v1/preferences/{userId}", "/api/preferences/{userId}"})
    public ResponseEntity<?> getPreferences(@PathVariable String userId) {
        Map<String, Object> pref = userPrefs.computeIfAbsent(userId, k -> {
            Map<String, Object> p = new HashMap<>();
            p.put("userId", userId);
            p.put("pushEnabled", true);
            p.put("emailEnabled", true);
            p.put("smsEnabled", true);
            return p;
        });
        return ResponseEntity.ok(pref);
    }

    @PutMapping({"/api/v1/preferences/{userId}", "/api/preferences/{userId}"})
    public ResponseEntity<?> updatePreferences(@PathVariable String userId, @RequestBody Map<String, Object> body) {
        Map<String, Object> pref = userPrefs.computeIfAbsent(userId, k -> new HashMap<>());
        pref.putAll(body);
        return ResponseEntity.ok(pref);
    }

    @GetMapping("/api/notifications/unread-count")
    public ResponseEntity<?> getUnreadCount() {
        return ResponseEntity.ok(Collections.singletonMap("unreadCount", 2));
    }

    @PutMapping({"/api/notifications/{id}/read", "/api/v1/notifications/{id}/read"})
    public ResponseEntity<?> markAsRead(@PathVariable String id) {
        for (Map<String, Object> notif : sampleNotifications) {
            if (String.valueOf(notif.get("id")).equals(id)) {
                notif.put("read", true);
                notif.put("isRead", true);
            }
        }
        return ResponseEntity.ok(Collections.singletonMap("message", "Notification marquee comme lue"));
    }

    @PutMapping({"/api/notifications/read-all", "/api/v1/notifications/read-all"})
    public ResponseEntity<?> markAllAsRead() {
        for (Map<String, Object> notif : sampleNotifications) {
            notif.put("read", true);
            notif.put("isRead", true);
        }
        return ResponseEntity.ok(Collections.singletonMap("message", "Toutes les notifications marquees comme lues"));
    }

    @DeleteMapping("/api/notifications/{id}")
    public ResponseEntity<?> deleteNotification(@PathVariable String id) {
        sampleNotifications.removeIf(n -> String.valueOf(n.get("id")).equals(id));
        return ResponseEntity.ok(Collections.singletonMap("message", "Notification supprimee"));
    }
}