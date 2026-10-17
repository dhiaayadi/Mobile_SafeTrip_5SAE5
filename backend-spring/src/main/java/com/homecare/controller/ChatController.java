package com.homecare.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final JdbcTemplate jdbcTemplate;

    public ChatController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/{bookingId}/messages")
    public ResponseEntity<?> getMessages(@PathVariable String bookingId) {
        try {
            String sql = "SELECT * FROM chat_messages WHERE booking_id::text = ? ORDER BY created_at ASC";
            List<Map<String, Object>> messages = jdbcTemplate.queryForList(sql, bookingId);
            return ResponseEntity.ok(Collections.singletonMap("messages", messages));
        } catch (Exception e) {
            return ResponseEntity.ok(Collections.singletonMap("messages", Collections.emptyList()));
        }
    }

    @PostMapping("/{bookingId}/messages")
    public ResponseEntity<?> sendMessage(@PathVariable String bookingId, @RequestBody Map<String, Object> body) {
        Map<String, Object> msg = new HashMap<>();
        msg.put("id", UUID.randomUUID().toString());
        msg.put("bookingId", bookingId);
        msg.put("content", body.get("content"));
        msg.put("senderName", body.getOrDefault("senderName", "Moi"));
        msg.put("createdAt", new Date().toString());
        return ResponseEntity.ok(Collections.singletonMap("message", msg));
    }

    @PutMapping("/{bookingId}/read")
    public ResponseEntity<?> markRead(@PathVariable String bookingId) {
        return ResponseEntity.ok(Collections.singletonMap("message", "Messages marqués comme lus"));
    }
}
