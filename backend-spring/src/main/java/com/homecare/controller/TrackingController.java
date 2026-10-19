package com.homecare.controller;

import com.homecare.util.LocationCalculator;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping
public class TrackingController {

    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;
    private final LocationCalculator locationCalculator;
    private final SimpMessagingTemplate messagingTemplate;
    private final Map<String, Map<String, Object>> interventionsCache = new ConcurrentHashMap<>();

    public TrackingController(org.springframework.jdbc.core.JdbcTemplate jdbcTemplate, LocationCalculator locationCalculator, SimpMessagingTemplate messagingTemplate) {
        this.jdbcTemplate = jdbcTemplate;
        this.locationCalculator = locationCalculator;
        this.messagingTemplate = messagingTemplate;
        initDefaultInterventions();
    }

    private void initDefaultInterventions() {
        Map<String, Object> dbInt = loadInterventionFromDb("1");
        if (dbInt != null) {
            interventionsCache.put("1", dbInt);
            if (dbInt.containsKey("interventionCode")) {
                interventionsCache.put(String.valueOf(dbInt.get("interventionCode")), dbInt);
            }
        } else {
            Map<String, Object> int1 = createInterventionMap(
                    "1",
                    "HC-2026-7939",
                    1L, "Eya Client", "+216 29 745 698", "eyahermi44@gmail.com",
                    2L, "Salma sousou", "+216 22 789 012",
                    "Prestation de Nettoyage à domicile", "Nettoyage",
                    "CONFIRMEE", "Réservation confirmée",
                    "14 rue de stade la marsa, Tunis",
                    36.8850, 10.3250,
                    36.8820, 10.3210,
                    12, 2.1
            );
            interventionsCache.put("1", int1);
            interventionsCache.put("HC-2026-7939", int1);
        }
    }

    private String capitalizeWords(String str) {
        if (str == null || str.isBlank()) return str;
        String[] words = str.trim().split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (String w : words) {
            if (!w.isEmpty()) {
                sb.append(Character.toUpperCase(w.charAt(0)))
                  .append(w.substring(1).toLowerCase())
                  .append(" ");
            }
        }
        return sb.toString().trim();
    }

    private Map<String, Object> loadInterventionFromDb(String idOrRef) {
        return loadInterventionFromDb(idOrRef, null, null, null);
    }

    private Map<String, Object> loadInterventionFromDb(String idOrRef, String userEmail, String userId, String role) {
        try {
            List<Map<String, Object>> rows = new ArrayList<>();

            // 1. If idOrRef is a specific UUID or reference number (not "1")
            if (idOrRef != null && !idOrRef.equals("1") && !idOrRef.isBlank()) {
                String sql = """
                    SELECT b.id as booking_id, b.reference_number, b.service_category, b.description,
                           b.status, b.address, b.notes, b.eta_minutes,
                           cu.id as client_id, cu.first_name as client_first_name, cu.last_name as client_last_name,
                           cu.email as client_email, cu.phone as client_phone,
                           pu.id as provider_id, pu.first_name as provider_first_name, pu.last_name as provider_last_name,
                           pu.email as provider_email,
                           pu.phone as provider_phone,
                           p.business_name, p.specialty, p.location_city
                    FROM bookings b
                    JOIN users cu ON b.client_id = cu.id
                    LEFT JOIN users pu ON b.provider_id = pu.id
                    LEFT JOIN providers p ON b.provider_id = p.id
                    WHERE LOWER(b.id::text) = LOWER(?) OR LOWER(b.reference_number) = LOWER(?)
                    LIMIT 1
                """;
                rows = jdbcTemplate.queryForList(sql, idOrRef.trim(), idOrRef.trim());
            }

            // 2. If not found or if idOrRef is "1", query by user context
            if (rows.isEmpty() && userEmail != null && !userEmail.isBlank()) {
                String cleanEmail = userEmail.trim().toLowerCase();
                boolean isClientRole = "client".equalsIgnoreCase(role);

                if (!isClientRole) {
                    // Try provider booking first
                    String providerBookingSql = """
                        SELECT b.id as booking_id, b.reference_number, b.service_category, b.description,
                               b.status, b.address, b.notes, b.eta_minutes,
                               cu.id as client_id, cu.first_name as client_first_name, cu.last_name as client_last_name,
                               cu.email as client_email, cu.phone as client_phone,
                               pu.id as provider_id, pu.first_name as provider_first_name, pu.last_name as provider_last_name,
                               pu.email as provider_email,
                               pu.phone as provider_phone,
                               p.business_name, p.specialty, p.location_city
                        FROM bookings b
                        JOIN users cu ON b.client_id = cu.id
                        JOIN users pu ON b.provider_id = pu.id
                        LEFT JOIN providers p ON b.provider_id = p.id
                        WHERE LOWER(pu.email) = ? OR pu.id::text = ?
                        ORDER BY CASE WHEN b.status = 'in_progress' THEN 1 WHEN b.status = 'confirmed' THEN 2 ELSE 3 END, b.updated_at DESC NULLS LAST, b.created_at DESC LIMIT 1
                    """;
                    rows = jdbcTemplate.queryForList(providerBookingSql, cleanEmail, userId != null ? userId : "");
                }

                if (rows.isEmpty() && isClientRole) {
                    // Try client booking
                    String clientBookingSql = """
                        SELECT b.id as booking_id, b.reference_number, b.service_category, b.description,
                               b.status, b.address, b.notes, b.eta_minutes,
                               cu.id as client_id, cu.first_name as client_first_name, cu.last_name as client_last_name,
                               cu.email as client_email, cu.phone as client_phone,
                               pu.id as provider_id, pu.first_name as provider_first_name, pu.last_name as provider_last_name,
                               pu.email as provider_email,
                               pu.phone as provider_phone,
                               p.business_name, p.specialty, p.location_city
                        FROM bookings b
                        JOIN users cu ON b.client_id = cu.id
                        LEFT JOIN users pu ON b.provider_id = pu.id
                        LEFT JOIN providers p ON b.provider_id = p.id
                        WHERE LOWER(cu.email) = ? OR cu.id::text = ?
                        ORDER BY CASE WHEN b.status = 'in_progress' THEN 1 WHEN b.status = 'confirmed' THEN 2 ELSE 3 END, b.updated_at DESC NULLS LAST, b.created_at DESC LIMIT 1
                    """;
                    rows = jdbcTemplate.queryForList(clientBookingSql, cleanEmail, userId != null ? userId : "");
                }
            }

            // 3. Fallback: latest booking in database (UNIQUEMENT si aucun utilisateur n'est spécifié)
            if (rows.isEmpty() && (userEmail == null || userEmail.isBlank())) {
                String fallbackSql = """
                    SELECT b.id as booking_id, b.reference_number, b.service_category, b.description,
                           b.status, b.address, b.notes, b.eta_minutes,
                           cu.id as client_id, cu.first_name as client_first_name, cu.last_name as client_last_name,
                           cu.email as client_email, cu.phone as client_phone,
                           pu.id as provider_id, pu.first_name as provider_first_name, pu.last_name as provider_last_name,
                           pu.email as provider_email,
                           pu.phone as provider_phone,
                           p.business_name, p.specialty, p.location_city
                    FROM bookings b
                    JOIN users cu ON b.client_id = cu.id
                    LEFT JOIN users pu ON b.provider_id = pu.id
                    LEFT JOIN providers p ON b.provider_id = p.id
                    ORDER BY CASE WHEN b.status = 'in_progress' THEN 1 WHEN b.status = 'confirmed' THEN 2 ELSE 3 END, b.updated_at DESC NULLS LAST, b.created_at DESC LIMIT 1
                """;
                rows = jdbcTemplate.queryForList(fallbackSql);
            }

            if (!rows.isEmpty()) {
                return convertRowToInterventionMap(rows.get(0));
            }
        } catch (Exception e) {
            System.err.println("DB load failed: " + e.getMessage());
        }
        return null;
    }

    private Map<String, Object> convertRowToInterventionMap(Map<String, Object> row) {
        if (row == null || row.isEmpty()) return null;
        Map<String, Object> map = new ConcurrentHashMap<>();
        String ref = (String) row.get("reference_number");
        Object bId = row.get("booking_id");
        String code = ref != null && !ref.isBlank() ? ref : (bId != null ? String.valueOf(bId) : "HC-2026-7939");
        map.put("id", code);
        map.put("bookingId", bId != null ? String.valueOf(bId) : "");
        map.put("interventionCode", code);

        // Client name
        String cFirst = (String) row.get("client_first_name");
        String cLast = (String) row.get("client_last_name");
        String clientFullName = (cFirst != null ? cFirst : "") + " " + (cLast != null ? cLast : "");
        clientFullName = clientFullName.trim().isEmpty() ? "Client HomeCare" : capitalizeWords(clientFullName.trim());
        Object cId = row.get("client_id");
        map.put("clientId", cId != null ? String.valueOf(cId) : "1");
        map.put("clientName", clientFullName);
        String cPhone = (String) row.get("client_phone");
        map.put("clientPhone", cPhone != null ? cPhone : "+216 29 745 698");
        map.put("clientEmail", row.get("client_email") != null ? String.valueOf(row.get("client_email")) : "");

        // Provider name
        String pFirst = (String) row.get("provider_first_name");
        String pLast = (String) row.get("provider_last_name");
        String providerFullName = (pFirst != null ? pFirst : "") + " " + (pLast != null ? pLast : "");
        providerFullName = providerFullName.trim().isEmpty() ? "Prestataire HomeCare" : capitalizeWords(providerFullName.trim());
        Object provIdObj = row.get("provider_id");
        map.put("providerId", provIdObj != null ? String.valueOf(provIdObj) : "2");
        map.put("providerName", providerFullName);
        String pPhone = (String) row.get("provider_phone");
        map.put("providerPhone", pPhone != null ? pPhone : "+216 22 789 012");
        map.put("providerEmail", row.get("provider_email") != null ? String.valueOf(row.get("provider_email")) : "");

        // Domain & Specialty from DB (from providers.specialty or service_category)
        String specialty = (String) row.get("specialty");
        String category = (String) row.get("service_category");
        String domain = specialty != null && !specialty.isBlank() ? specialty : (category != null ? category : "Prestation de service");
        domain = capitalizeWords(domain);
        map.put("serviceCategory", domain);
        map.put("specialty", domain);
        map.put("serviceTitle", "Prestation de " + domain + " à domicile");

        // Exact description written by client for this booking
        String clientDesc = (String) row.get("description");
        if (clientDesc == null || clientDesc.isBlank()) {
            clientDesc = (String) row.get("notes");
        }
        String exactDescription = clientDesc != null ? clientDesc.trim() : "";
        map.put("description", exactDescription);
        map.put("notes", exactDescription);

        // Status & Address
        String dbStatus = (String) row.get("status");
        String status = "CONFIRMEE";
        String label = "Réservation confirmée";
        if ("provider_en_route".equalsIgnoreCase(dbStatus)) {
            status = "EN_ROUTE";
            label = "Prestataire en route";
        } else if ("provider_arrived".equalsIgnoreCase(dbStatus)) {
            status = "ARRIVE";
            label = "Arrivé sur place";
        } else if ("in_progress".equalsIgnoreCase(dbStatus)) {
            status = "EN_COURS";
            label = "Intervention en cours";
        } else if ("completed".equalsIgnoreCase(dbStatus)) {
            status = "TERMINEE";
            label = "Mission terminée";
        } else if ("cancelled".equalsIgnoreCase(dbStatus)) {
            status = "ANNULEE";
            label = "Annulée";
        }
        map.put("status", status);
        map.put("statusLabel", label);
        String addr = (String) row.get("address");
        map.put("address", addr != null ? addr : "14 rue de stade la marsa, Tunis");

        map.put("clientLatitude", 36.8850);
        map.put("clientLongitude", 10.3250);
        map.put("providerLatitude", 36.8820);
        map.put("providerLongitude", 10.3210);
        map.put("etaMinutes", 12);
        map.put("distanceRemainingKm", 2.1);
        map.put("scheduledAt", LocalDateTime.now().minusHours(1).format(DateTimeFormatter.ISO_DATE_TIME));
        map.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
        map.put("photosAvantCount", 0);
        map.put("photosApresCount", 0);
        map.put("totalMessagesCount", 0);

        List<Map<String, Object>> timeline = new ArrayList<>();
        Map<String, Object> t1 = new HashMap<>();
        t1.put("id", 1L);
        t1.put("toStatus", status);
        t1.put("toStatusLabel", label);
        t1.put("changedBy", "SYSTEM");
        t1.put("note", "Intervention de " + domain + " enregistrée");
        t1.put("timestamp", LocalDateTime.now().minusHours(1).format(DateTimeFormatter.ISO_DATE_TIME));
        timeline.add(t1);
        map.put("timeline", timeline);

        return map;
    }

    private Map<String, Object> createInterventionMap(
            String id, String code,
            Long clientId, String clientName, String clientPhone, String clientEmail,
            Long providerId, String providerName, String providerPhone,
            String serviceTitle, String serviceCategory,
            String status, String statusLabel,
            String address,
            double clientLat, double clientLon,
            double providerLat, double providerLon,
            int etaMin, double distKm
    ) {
        Map<String, Object> map = new ConcurrentHashMap<>();
        map.put("id", 1L);
        map.put("interventionCode", code);
        map.put("clientId", clientId);
        map.put("clientName", clientName);
        map.put("clientPhone", clientPhone);
        map.put("clientEmail", clientEmail);
        map.put("providerId", providerId);
        map.put("providerName", providerName);
        map.put("providerPhone", providerPhone);
        map.put("serviceTitle", serviceTitle);
        map.put("serviceCategory", serviceCategory);
        map.put("specialty", serviceCategory);
        map.put("status", status);
        map.put("statusLabel", statusLabel);
        map.put("address", address);
        map.put("clientLatitude", clientLat);
        map.put("clientLongitude", clientLon);
        map.put("providerLatitude", providerLat);
        map.put("providerLongitude", providerLon);
        map.put("etaMinutes", etaMin);
        map.put("distanceRemainingKm", distKm);
        map.put("scheduledAt", LocalDateTime.now().minusHours(1).format(DateTimeFormatter.ISO_DATE_TIME));
        map.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
        map.put("photosAvantCount", 2);
        map.put("photosApresCount", 1);
        map.put("totalMessagesCount", 4);
        map.put("notes", "");
        map.put("description", "");

        List<Map<String, Object>> timeline = new ArrayList<>();
        Map<String, Object> t1 = new HashMap<>();
        t1.put("id", 1L);
        t1.put("toStatus", "CONFIRMEE");
        t1.put("toStatusLabel", "Réservation confirmée");
        t1.put("changedBy", "SYSTEM");
        t1.put("note", "Intervention validée");
        t1.put("timestamp", LocalDateTime.now().minusHours(1).format(DateTimeFormatter.ISO_DATE_TIME));
        timeline.add(t1);
        map.put("timeline", timeline);

        return map;
    }

    private Map<String, Object> getOrCreateIntervention(String id) {
        return getOrCreateIntervention(id, null, null, null);
    }

    private Map<String, Object> getOrCreateIntervention(String id, String userEmail, String userId, String role) {
        String cacheKey = id != null ? id : "1";
        if (userEmail != null && !userEmail.isBlank() && ("1".equals(id) || id == null)) {
            cacheKey = "user_" + userEmail.trim().toLowerCase();
        }

        // Always check DB to refresh domain, description, and client info
        Map<String, Object> dbInt = loadInterventionFromDb(id, userEmail, userId, role);
        if (dbInt != null) {
            Map<String, Object> existing = interventionsCache.get(cacheKey);
            if (existing == null && id != null && interventionsCache.containsKey(id)) {
                existing = interventionsCache.get(id);
            }
            if (existing == null && dbInt.containsKey("interventionCode")) {
                existing = interventionsCache.get(String.valueOf(dbInt.get("interventionCode")));
            }
            if (existing == null && dbInt.containsKey("bookingId")) {
                existing = interventionsCache.get(String.valueOf(dbInt.get("bookingId")));
            }
            if (existing != null && existing.get("status") != null) {
                // Retain live status and progress from memory
                dbInt.put("status", existing.get("status"));
                dbInt.put("statusLabel", existing.get("statusLabel"));
                if (existing.containsKey("timeline")) {
                    dbInt.put("timeline", existing.get("timeline"));
                }
                if (existing.containsKey("etaMinutes")) {
                    dbInt.put("etaMinutes", existing.get("etaMinutes"));
                }
                if (existing.containsKey("distanceRemainingKm")) {
                    dbInt.put("distanceRemainingKm", existing.get("distanceRemainingKm"));
                }
            }
            interventionsCache.put(cacheKey, dbInt);
            if (id != null) {
                interventionsCache.put(id, dbInt);
            }
            if (dbInt.containsKey("interventionCode")) {
                interventionsCache.put(String.valueOf(dbInt.get("interventionCode")), dbInt);
            }
            if (dbInt.containsKey("bookingId")) {
                interventionsCache.put(String.valueOf(dbInt.get("bookingId")), dbInt);
            }
            return dbInt;
        }

        if (interventionsCache.containsKey(cacheKey)) {
            return interventionsCache.get(cacheKey);
        }

        // If an explicit user requested their intervention and none exists in DB:
        if (userEmail != null && !userEmail.isBlank() && ("1".equals(id) || id == null)) {
            return null;
        }

        if (id != null && interventionsCache.containsKey(id)) {
            return interventionsCache.get(id);
        }
        initDefaultInterventions();
        return interventionsCache.get("1");
    }

    private void refreshAllInterventionsFromDb() {
        try {
            String sql = """
                SELECT b.id as booking_id, b.reference_number, b.service_category, b.description,
                       b.status, b.address, b.notes, b.eta_minutes,
                       cu.id as client_id, cu.first_name as client_first_name, cu.last_name as client_last_name,
                       cu.email as client_email, cu.phone as client_phone,
                       pu.id as provider_id, pu.first_name as provider_first_name, pu.last_name as provider_last_name,
                       pu.email as provider_email,
                       pu.phone as provider_phone,
                       p.business_name, p.specialty, p.location_city
                FROM bookings b
                JOIN users cu ON b.client_id = cu.id
                LEFT JOIN users pu ON b.provider_id = pu.id
                LEFT JOIN providers p ON b.provider_id = p.id
                ORDER BY b.created_at DESC
            """;
            List<Map<String, Object>> rows = jdbcTemplate.queryForList(sql);
            for (Map<String, Object> row : rows) {
                Map<String, Object> map = convertRowToInterventionMap(row);
                if (map != null) {
                    String ref = (String) map.get("interventionCode");
                    String bId = (String) map.get("bookingId");
                    if (ref != null) interventionsCache.put(ref, map);
                    if (bId != null) interventionsCache.put(bId, map);
                }
            }
        } catch (Exception e) {
            System.err.println("refreshAllInterventionsFromDb error: " + e.getMessage());
        }
    }

    @GetMapping({"/api/v1/tracking/interventions", "/api/tracking/interventions"})
    public ResponseEntity<List<Map<String, Object>>> getAllInterventions() {
        refreshAllInterventionsFromDb();
        Map<String, Map<String, Object>> distinct = new LinkedHashMap<>();
        for (Map<String, Object> iv : interventionsCache.values()) {
            String key = (String) iv.get("interventionCode");
            if (key == null) key = String.valueOf(iv.get("id"));
            distinct.put(key, iv);
        }
        return ResponseEntity.ok(new ArrayList<>(distinct.values()));
    }

    @GetMapping({"/api/v1/tracking/interventions/{id}", "/api/tracking/interventions/{id}"})
    public ResponseEntity<Map<String, Object>> getTracking(
            @PathVariable String id,
            @RequestParam(value = "userEmail", required = false) String userEmail,
            @RequestParam(value = "userId", required = false) String userId,
            @RequestParam(value = "role", required = false) String role) {
        Map<String, Object> iv = getOrCreateIntervention(id, userEmail, userId, role);
        if (iv == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(iv);
    }

    @PatchMapping({"/api/v1/tracking/interventions/{id}/status", "/api/tracking/interventions/{id}/status"})
    public ResponseEntity<Map<String, Object>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {

        String userEmail = (String) body.get("userEmail");
        String userId = (String) body.get("userId");
        String bookingId = (String) body.get("bookingId");
        String bookingCode = (String) body.get("bookingCode");

        // 1. Retrieve the target tracking
        Map<String, Object> tracking = null;
        if (bookingId != null && !bookingId.isBlank() && interventionsCache.containsKey(bookingId)) {
            tracking = interventionsCache.get(bookingId);
        }
        if (tracking == null && bookingCode != null && !bookingCode.isBlank() && interventionsCache.containsKey(bookingCode)) {
            tracking = interventionsCache.get(bookingCode);
        }
        if (tracking == null) {
            tracking = getOrCreateIntervention(id, userEmail, userId, "prestataire");
        }

        String newStatus = (String) body.getOrDefault("newStatus", body.getOrDefault("status", "EN_ROUTE"));

        String label = switch (newStatus) {
            case "EN_ROUTE" -> "Prestataire en route";
            case "ARRIVE" -> "Arrivé sur place";
            case "EN_COURS" -> "Intervention en cours";
            case "TERMINEE" -> "Mission terminée";
            case "ANNULEE" -> "Annulée";
            default -> "Réservation confirmée";
        };

        tracking.put("status", newStatus);
        tracking.put("statusLabel", label);
        tracking.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> timeline = (List<Map<String, Object>>) tracking.computeIfAbsent("timeline", k -> new ArrayList<>());
        Map<String, Object> entry = new HashMap<>();
        entry.put("id", (long) (timeline.size() + 1));
        entry.put("toStatus", newStatus);
        entry.put("toStatusLabel", label);
        entry.put("changedBy", body.getOrDefault("changedBy", "PRESTATAIRE"));
        entry.put("note", body.getOrDefault("note", "Mise à jour de statut"));
        entry.put("timestamp", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
        timeline.add(entry);
        if ("ARRIVE".equals(newStatus)) {
            tracking.put("etaMinutes", 0);
            tracking.put("distanceRemainingKm", 0.0);
        }

        // 2. Persist in PostgreSQL database
        try {
            String pgStatus = switch (newStatus) {
                case "EN_ROUTE" -> "provider_en_route";
                case "ARRIVE" -> "provider_arrived";
                case "EN_COURS" -> "in_progress";
                case "TERMINEE" -> "completed";
                case "ANNULEE" -> "cancelled";
                default -> "confirmed";
            };
            Object bId = tracking.get("bookingId");
            Object bRef = tracking.get("interventionCode");
            if (bId != null) {
                jdbcTemplate.update("UPDATE bookings SET status = ?::booking_status, updated_at = NOW() WHERE id::text = ?", pgStatus, String.valueOf(bId));
            } else if (bRef != null) {
                jdbcTemplate.update("UPDATE bookings SET status = ?::booking_status, updated_at = NOW() WHERE reference_number = ?", pgStatus, String.valueOf(bRef));
            }
        } catch (Exception ex) {
            System.err.println("DB update status error: " + ex.getMessage());
        }

        // 3. Synchronize status across ALL caches so client and provider immediately see it
        String targetBookingId = tracking.get("bookingId") != null ? String.valueOf(tracking.get("bookingId")) : null;
        String targetRef = tracking.get("interventionCode") != null ? String.valueOf(tracking.get("interventionCode")) : null;

        for (Map.Entry<String, Map<String, Object>> e : interventionsCache.entrySet()) {
            Map<String, Object> val = e.getValue();
            if (val != null) {
                String vbId = val.get("bookingId") != null ? String.valueOf(val.get("bookingId")) : null;
                String vbRef = val.get("interventionCode") != null ? String.valueOf(val.get("interventionCode")) : null;
                if ((targetBookingId != null && targetBookingId.equals(vbId)) ||
                    (targetRef != null && targetRef.equals(vbRef)) ||
                    "1".equals(e.getKey()) ||
                    (id != null && id.equals(e.getKey()))) {
                    val.put("status", newStatus);
                    val.put("statusLabel", label);
                    val.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
                    val.put("timeline", timeline);
                    if ("ARRIVE".equals(newStatus)) {
                        val.put("etaMinutes", 0);
                        val.put("distanceRemainingKm", 0.0);
                    }
                }
            }
        }

        // 4. Broadcast via WebSocket to all relevant topics
        messagingTemplate.convertAndSend("/topic/tracking/1", tracking);
        messagingTemplate.convertAndSend("/topic/intervention/1/tracking", tracking);
        messagingTemplate.convertAndSend("/topic/interventions/1/status", tracking);

        if (id != null && !id.equals("1")) {
            messagingTemplate.convertAndSend("/topic/tracking/" + id, tracking);
            messagingTemplate.convertAndSend("/topic/intervention/" + id + "/tracking", tracking);
            messagingTemplate.convertAndSend("/topic/interventions/" + id + "/status", tracking);
        }
        if (targetRef != null && !targetRef.equals(id)) {
            messagingTemplate.convertAndSend("/topic/tracking/" + targetRef, tracking);
            messagingTemplate.convertAndSend("/topic/intervention/" + targetRef + "/tracking", tracking);
            messagingTemplate.convertAndSend("/topic/interventions/" + targetRef + "/status", tracking);
        }

        // Notification envoyee immediatement au client
        Map<String, Object> notif = new HashMap<>();
        notif.put("id", System.currentTimeMillis());
        notif.put("recipientId", tracking.get("clientId"));
        notif.put("recipientContact", tracking.get("clientEmail"));
        notif.put("channel", "PUSH");
        notif.put("type", "STATUS_CHANGE");
        notif.put("status", "SENT");
        notif.put("newStatus", newStatus);
        notif.put("sentAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
        notif.put("createdAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
        notif.put("read", false);
        notif.put("isRead", false);
        notif.put("interventionId", Long.valueOf(id != null && id.matches("\\d+") ? id : "1"));

        if ("ARRIVE".equals(newStatus)) {
            notif.put("title", "📍 Le prestataire est arrivé !");
            notif.put("content", tracking.get("providerName") + " est arrivé sur place devant votre adresse. Vous pouvez l'accueillir.");
        } else if ("EN_ROUTE".equals(newStatus)) {
            notif.put("title", "🚗 Prestataire en route");
            notif.put("content", tracking.get("providerName") + " est en route vers votre domicile.");
        } else if ("EN_COURS".equals(newStatus)) {
            notif.put("title", "🔧 Intervention en cours");
            notif.put("content", tracking.get("providerName") + " a commencé les travaux d'intervention.");
        } else if ("TERMINEE".equals(newStatus)) {
            notif.put("title", "✅ Mission terminée");
            notif.put("content", tracking.get("providerName") + " a terminé la prestation. Vous pouvez débloquer le paiement et évaluer.");
        } else {
            notif.put("title", "Mise à jour d'intervention");
            notif.put("content", "Nouveau statut de votre intervention : " + label);
        }

        NotificationController.addNotification(notif);
        messagingTemplate.convertAndSend("/topic/notifications", notif);
        if (tracking.get("clientId") != null) {
            messagingTemplate.convertAndSend("/topic/notifications/" + tracking.get("clientId"), notif);
        }

        return ResponseEntity.ok(Map.of(
                "message", "Statut mis a jour avec succes",
                "newStatus", newStatus,
                "statusLabel", label,
                "tracking", tracking,
                "notification", notif
        ));
    }

    @PostMapping({"/api/v1/tracking/interventions/{id}/location", "/api/tracking/interventions/{id}/location"})
    public ResponseEntity<Map<String, Object>> updateLocation(
            @PathVariable String id,
            @RequestBody Map<String, Object> body) {

        Map<String, Object> tracking = getOrCreateIntervention(id);
        double lat = ((Number) body.get("latitude")).doubleValue();
        double lon = ((Number) body.get("longitude")).doubleValue();
        Double speed = body.containsKey("speedKmH") ? ((Number) body.get("speedKmH")).doubleValue() : 35.0;

        double clientLat = ((Number) tracking.get("clientLatitude")).doubleValue();
        double clientLon = ((Number) tracking.get("clientLongitude")).doubleValue();

        double distKm = locationCalculator.calculateDistanceKm(lat, lon, clientLat, clientLon);
        int etaMin = locationCalculator.estimateEtaMinutes(distKm, speed);

        tracking.put("providerLatitude", lat);
        tracking.put("providerLongitude", lon);
        tracking.put("distanceRemainingKm", distKm);
        tracking.put("etaMinutes", etaMin);
        tracking.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));

        if (distKm <= 0.04 && "EN_ROUTE".equals(tracking.get("status"))) {
            tracking.put("status", "ARRIVE");
            tracking.put("statusLabel", "Arrive sur place (Detecte via GPS)");
        }

        messagingTemplate.convertAndSend("/topic/tracking/" + id + "/location", Map.of(
                "latitude", lat,
                "longitude", lon,
                "etaMinutes", etaMin,
                "distanceRemainingKm", distKm,
                "status", tracking.get("status")
        ));
        messagingTemplate.convertAndSend("/topic/tracking/" + id, tracking);

        return ResponseEntity.ok(Map.of(
                "message", "Position GPS mise a jour",
                "etaMinutes", etaMin,
                "distanceRemainingKm", distKm,
                "status", tracking.get("status"),
                "tracking", tracking
        ));
    }

    @PostMapping({"/api/v1/demo/simulate-step/{id}", "/api/demo/simulate-step/{id}", "/api/tracking/simulate-step/{id}"})
    public ResponseEntity<Map<String, Object>> simulateGpsStep(@PathVariable String id) {
        Map<String, Object> tracking = getOrCreateIntervention(id);

        double clientLat = ((Number) tracking.get("clientLatitude")).doubleValue();
        double clientLon = ((Number) tracking.get("clientLongitude")).doubleValue();
        double curLat = ((Number) tracking.get("providerLatitude")).doubleValue();
        double curLon = ((Number) tracking.get("providerLongitude")).doubleValue();

        double stepLat = curLat + (clientLat - curLat) * 0.25;
        double stepLon = curLon + (clientLon - curLon) * 0.25;

        double distKm = locationCalculator.calculateDistanceKm(stepLat, stepLon, clientLat, clientLon);
        int etaMin = locationCalculator.estimateEtaMinutes(distKm, 35.0);

        tracking.put("providerLatitude", Math.round(stepLat * 1000000.0) / 1000000.0);
        tracking.put("providerLongitude", Math.round(stepLon * 1000000.0) / 1000000.0);
        tracking.put("distanceRemainingKm", distKm);
        tracking.put("etaMinutes", etaMin);
        tracking.put("updatedAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));

        if (distKm <= 0.04) {
            tracking.put("status", "ARRIVE");
            tracking.put("statusLabel", "Arrive sur place (Detection automatique GPS)");
            tracking.put("etaMinutes", 0);
            tracking.put("distanceRemainingKm", 0.0);

            Map<String, Object> notif = new HashMap<>();
            notif.put("id", System.currentTimeMillis());
            notif.put("recipientId", tracking.get("clientId"));
            notif.put("recipientContact", tracking.get("clientEmail"));
            notif.put("channel", "PUSH");
            notif.put("type", "STATUS_CHANGE");
            notif.put("title", "📍 Le prestataire est arrivé !");
            notif.put("content", tracking.get("providerName") + " est arrivé sur place devant votre adresse.");
            notif.put("status", "SENT");
            notif.put("sentAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
            notif.put("createdAt", LocalDateTime.now().format(DateTimeFormatter.ISO_DATE_TIME));
            notif.put("read", false);
            notif.put("isRead", false);
            notif.put("interventionId", Long.valueOf(id));
            NotificationController.addNotification(notif);
            messagingTemplate.convertAndSend("/topic/notifications", notif);
            if (tracking.get("clientId") != null) {
                messagingTemplate.convertAndSend("/topic/notifications/" + tracking.get("clientId"), notif);
            }
        } else if ("CONFIRMEE".equals(tracking.get("status"))) {
            tracking.put("status", "EN_ROUTE");
            tracking.put("statusLabel", "Prestataire en route");
        }

        Map<String, Object> locMap = Map.of(
                "latitude", tracking.get("providerLatitude"),
                "longitude", tracking.get("providerLongitude"),
                "etaMinutes", etaMin,
                "distanceRemainingKm", distKm,
                "status", tracking.get("status")
        );

        messagingTemplate.convertAndSend("/topic/tracking/" + id, tracking);
        messagingTemplate.convertAndSend("/topic/intervention/" + id + "/tracking", tracking);
        messagingTemplate.convertAndSend("/topic/tracking/" + id + "/location", locMap);
        messagingTemplate.convertAndSend("/topic/intervention/" + id + "/location", locMap);

        return ResponseEntity.ok(Map.of(
                "message", "Simulation GPS effectuee avec succes",
                "newLatitude", tracking.get("providerLatitude"),
                "newLongitude", tracking.get("providerLongitude"),
                "etaMinutes", etaMin,
                "distanceRemainingKm", distKm,
                "status", tracking.get("status"),
                "tracking", tracking
        ));
    }

    @GetMapping("/api/v1/demo/info")
    public ResponseEntity<Map<String, Object>> getInfo() {
        return ResponseEntity.ok(Map.of(
                "module", "Module 4 : Suivi en Direct et Communication",
                "features", List.of("Tracking GPS temps reel", "Calcul ETA Haversine", "WebSocket STOMP", "Detection automatique arrivee <40m")
        ));
    }
}