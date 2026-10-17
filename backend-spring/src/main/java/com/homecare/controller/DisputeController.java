package com.homecare.controller;

import com.homecare.dto.DisputeRequest;
import com.homecare.service.DisputeService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/disputes")
public class DisputeController {

    private final DisputeService disputeService;

    public DisputeController(DisputeService disputeService) {
        this.disputeService = disputeService;
    }

    @PostMapping
    public ResponseEntity<?> createDispute(@RequestBody DisputeRequest request) {
        UUID userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        try {
            Map<String, Object> dispute = disputeService.createDispute(userId, request);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Réclamation créée avec succès");
            response.put("dispute", dispute);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la création de la réclamation: " + e.getMessage()));
        }
    }

    @GetMapping
    public ResponseEntity<?> getDisputes(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {

        UUID userId = SecurityUtils.getCurrentUserId();
        String role = SecurityUtils.getCurrentUserRole();

        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        Map<String, Object> result = disputeService.getDisputes(userId, role, status, page, limit);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getDisputeById(@PathVariable UUID id) {
        Map<String, Object> dispute = disputeService.getDisputeById(id);
        if (dispute == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Réclamation non trouvée"));
        }
        return ResponseEntity.ok(Collections.singletonMap("dispute", dispute));
    }

    @PutMapping("/{id}/investigate")
    public ResponseEntity<?> investigateDispute(@PathVariable UUID id) {
        String role = SecurityUtils.getCurrentUserRole();
        if (role != null && !"admin".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Accès refusé. Rôle administrateur requis."));
        }

        Map<String, Object> updated = disputeService.resolveDispute(id, "in_investigation", "Enquête ouverte par l'administrateur");
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Enquête ouverte");
        response.put("dispute", updated);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<?> resolveDispute(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        String role = SecurityUtils.getCurrentUserRole();
        if (role != null && !"admin".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Accès refusé. Rôle administrateur requis."));
        }

        String status = body.containsKey("status") ? String.valueOf(body.get("status")) : "resolved";
        String resolution = "Résolu par l'administrateur";
        if (body.containsKey("resolution")) {
            resolution = String.valueOf(body.get("resolution"));
        } else if (body.containsKey("decision")) {
            resolution = String.valueOf(body.get("decision"));
            if (body.containsKey("notes")) {
                resolution += " : " + body.get("notes");
            }
        }

        Map<String, Object> updated = disputeService.resolveDispute(id, status, resolution);
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Réclamation résolue");
        response.put("dispute", updated);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/close")
    public ResponseEntity<?> closeDispute(@PathVariable UUID id) {
        Map<String, Object> updated = disputeService.resolveDispute(id, "closed", "Litige clôturé");
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Litige clôturé");
        response.put("dispute", updated);
        return ResponseEntity.ok(response);
    }
}
