package com.homecare.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@RestController
@RequestMapping
public class PhotoController {

    private final SimpMessagingTemplate messagingTemplate;
    private final JdbcTemplate jdbcTemplate;

    public PhotoController(SimpMessagingTemplate messagingTemplate, JdbcTemplate jdbcTemplate) {
        this.messagingTemplate = messagingTemplate;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping({"/api/v1/photos/intervention/{id}", "/api/photos/intervention/{id}"})
    public ResponseEntity<List<Map<String, Object>>> getPhotos(
            @PathVariable String id,
            @RequestParam(value = "userEmail", required = false) String userEmail,
            @RequestParam(value = "userId", required = false) String userId,
            @RequestParam(value = "role", required = false) String role,
            @RequestParam(value = "bookingId", required = false) String bookingId,
            @RequestParam(value = "bookingCode", required = false) String bookingCode
    ) {
        try {
            List<Map<String, Object>> rows = new ArrayList<>();
            String cleanEmail = userEmail != null ? userEmail.trim().toLowerCase() : null;
            boolean isProvider = "prestataire".equalsIgnoreCase(role) || "provider".equalsIgnoreCase(role);

            // 1. If explicit bookingId or bookingCode is given
            if (bookingId != null && !bookingId.isBlank()) {
                String sql = "SELECT * FROM intervention_photos WHERE booking_id::text = ? ORDER BY created_at ASC";
                rows = jdbcTemplate.queryForList(sql, bookingId.trim());
            } else if (bookingCode != null && !bookingCode.isBlank()) {
                String sql = "SELECT * FROM intervention_photos WHERE reference_number = ? ORDER BY created_at ASC";
                rows = jdbcTemplate.queryForList(sql, bookingCode.trim());
            } else if (id != null && !id.equals("1") && !id.isBlank()) {
                String sql = "SELECT * FROM intervention_photos WHERE booking_id::text = ? OR reference_number = ? ORDER BY created_at ASC";
                rows = jdbcTemplate.queryForList(sql, id.trim(), id.trim());
            }

            // 2. If user is a provider: show ONLY this provider's photos (no other provider photos)
            if (rows.isEmpty() && isProvider && cleanEmail != null) {
                String sql = "SELECT * FROM intervention_photos WHERE LOWER(provider_email) = ? ORDER BY created_at ASC";
                rows = jdbcTemplate.queryForList(sql, cleanEmail);
            }

            // 3. If user is a client: show photos for this client's active intervention
            if (rows.isEmpty() && cleanEmail != null && !isProvider) {
                String sql = """
                    SELECT p.* FROM intervention_photos p
                    JOIN bookings b ON p.booking_id = b.id
                    JOIN users cu ON b.client_id = cu.id
                    WHERE LOWER(cu.email) = ?
                    ORDER BY CASE WHEN b.status IN ('provider_arrived'::booking_status, 'provider_en_route'::booking_status, 'in_progress'::booking_status) THEN 1 ELSE 2 END,
                             p.created_at ASC
                """;
                rows = jdbcTemplate.queryForList(sql, cleanEmail);
            }

            List<Map<String, Object>> result = new ArrayList<>();
            for (Map<String, Object> r : rows) {
                Map<String, Object> item = new HashMap<>();
                item.put("id", r.get("id"));
                item.put("interventionId", id);
                item.put("bookingId", String.valueOf(r.get("booking_id")));
                item.put("referenceNumber", r.get("reference_number"));
                item.put("fileName", r.get("file_name"));
                item.put("photoUrl", r.get("photo_url"));
                item.put("fileUrl", r.get("photo_url"));
                item.put("photoType", r.get("photo_type"));
                item.put("caption", r.get("caption"));
                item.put("uploadedAt", r.get("created_at") != null ? String.valueOf(r.get("created_at")) : LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
                item.put("providerEmail", r.get("provider_email"));
                item.put("clientEmail", r.get("client_email"));
                result.add(item);
            }
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            System.err.println("Erreur getPhotos: " + e.getMessage());
            return ResponseEntity.ok(new ArrayList<>());
        }
    }

    @PostMapping({"/api/v1/photos/upload", "/api/photos/upload"})
    public ResponseEntity<Map<String, Object>> uploadPhoto(
            @RequestParam("file") MultipartFile file,
            @RequestParam("interventionId") String interventionId,
            @RequestParam(value = "photoType", defaultValue = "APRES") String photoType,
            @RequestParam(value = "caption", required = false) String caption,
            @RequestParam(value = "userEmail", required = false) String userEmail,
            @RequestParam(value = "userId", required = false) String userId,
            @RequestParam(value = "role", required = false) String role,
            @RequestParam(value = "bookingId", required = false) String bookingId,
            @RequestParam(value = "bookingCode", required = false) String bookingCode
    ) {
        try {
            Path uploadDir = Paths.get("uploads/photos").toAbsolutePath().normalize();
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }

            String originalFilename = file.getOriginalFilename();
            String ext = "";
            if (originalFilename != null && originalFilename.contains(".")) {
                ext = originalFilename.substring(originalFilename.lastIndexOf("."));
            } else {
                ext = ".jpg";
            }
            String filename = UUID.randomUUID().toString() + ext;
            Path targetPath = uploadDir.resolve(filename);

            file.transferTo(targetPath.toFile());

            String photoUrl = "/uploads/photos/" + filename;

            String cleanCaption = (caption != null && !caption.trim().isEmpty())
                    ? caption.trim()
                    : ("Photo " + (photoType.equalsIgnoreCase("AVANT") ? "avant intervention" : "après intervention"));

            // Resolve target booking info from DB
            String targetBookingId = bookingId;
            String targetRef = bookingCode;
            String targetProviderId = null;
            String targetProviderEmail = userEmail;
            String targetClientId = null;
            String targetClientEmail = null;

            try {
                List<Map<String, Object>> bookingRows = new ArrayList<>();
                if (targetBookingId != null && !targetBookingId.isBlank()) {
                    bookingRows = jdbcTemplate.queryForList(
                        "SELECT b.id, b.reference_number, b.provider_id, pu.email as provider_email, b.client_id, cu.email as client_email " +
                        "FROM bookings b JOIN users cu ON b.client_id = cu.id LEFT JOIN users pu ON b.provider_id = pu.id WHERE b.id::text = ?", targetBookingId);
                } else if (targetRef != null && !targetRef.isBlank()) {
                    bookingRows = jdbcTemplate.queryForList(
                        "SELECT b.id, b.reference_number, b.provider_id, pu.email as provider_email, b.client_id, cu.email as client_email " +
                        "FROM bookings b JOIN users cu ON b.client_id = cu.id LEFT JOIN users pu ON b.provider_id = pu.id WHERE b.reference_number = ?", targetRef);
                } else if (userEmail != null && !userEmail.isBlank()) {
                    bookingRows = jdbcTemplate.queryForList(
                        "SELECT b.id, b.reference_number, b.provider_id, pu.email as provider_email, b.client_id, cu.email as client_email " +
                        "FROM bookings b JOIN users cu ON b.client_id = cu.id LEFT JOIN users pu ON b.provider_id = pu.id " +
                        "WHERE LOWER(pu.email) = ? ORDER BY b.created_at DESC LIMIT 1", userEmail.trim().toLowerCase());
                }

                if (!bookingRows.isEmpty()) {
                    Map<String, Object> brow = bookingRows.get(0);
                    targetBookingId = String.valueOf(brow.get("id"));
                    targetRef = (String) brow.get("reference_number");
                    targetProviderId = brow.get("provider_id") != null ? String.valueOf(brow.get("provider_id")) : null;
                    if (brow.get("provider_email") != null) targetProviderEmail = (String) brow.get("provider_email");
                    targetClientId = brow.get("client_id") != null ? String.valueOf(brow.get("client_id")) : null;
                    targetClientEmail = (String) brow.get("client_email");
                }
            } catch (Exception ex) {
                System.err.println("Erreur résolution booking pour photo: " + ex.getMessage());
            }

            // Persist to PostgreSQL intervention_photos table
            Long generatedId = System.currentTimeMillis();
            try {
                String insertSql = """
                    INSERT INTO intervention_photos (booking_id, reference_number, provider_id, provider_email, client_id, client_email, photo_type, file_name, photo_url, caption, created_at)
                    VALUES (?::uuid, ?, ?::uuid, ?, ?::uuid, ?, ?, ?, ?, ?, NOW())
                    RETURNING id
                """;
                List<Long> ids = jdbcTemplate.query(insertSql, (rs, rowNum) -> rs.getLong("id"),
                    targetBookingId != null ? targetBookingId : null,
                    targetRef,
                    targetProviderId != null ? targetProviderId : null,
                    targetProviderEmail,
                    targetClientId != null ? targetClientId : null,
                    targetClientEmail,
                    photoType.toUpperCase(),
                    filename,
                    photoUrl,
                    cleanCaption
                );
                if (!ids.isEmpty()) {
                    generatedId = ids.get(0);
                }
            } catch (Exception ex) {
                System.err.println("DB insert photo error: " + ex.getMessage());
            }

            Map<String, Object> photoObj = new HashMap<>();
            photoObj.put("id", generatedId);
            photoObj.put("interventionId", interventionId);
            photoObj.put("bookingId", targetBookingId);
            photoObj.put("referenceNumber", targetRef);
            photoObj.put("fileName", filename);
            photoObj.put("photoUrl", photoUrl);
            photoObj.put("fileUrl", photoUrl);
            photoObj.put("photoType", photoType.toUpperCase());
            photoObj.put("caption", cleanCaption);
            photoObj.put("uploadedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
            photoObj.put("providerEmail", targetProviderEmail);
            photoObj.put("clientEmail", targetClientEmail);

            // Broadcast via WebSocket
            messagingTemplate.convertAndSend("/topic/photos/" + interventionId, photoObj);
            messagingTemplate.convertAndSend("/topic/photos/1", photoObj);
            if (targetRef != null && !targetRef.equals(interventionId)) {
                messagingTemplate.convertAndSend("/topic/photos/" + targetRef, photoObj);
            }

            return ResponseEntity.ok(photoObj);
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Erreur lors de l'enregistrement de la photo: " + e.getMessage()));
        }
    }
}