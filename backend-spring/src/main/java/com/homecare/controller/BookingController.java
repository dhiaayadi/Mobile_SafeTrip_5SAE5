package com.homecare.controller;

import com.homecare.dto.BookingRequest;
import com.homecare.dto.StatusUpdateRequest;
import com.homecare.model.User;
import com.homecare.repository.UserRepository;
import com.homecare.service.BookingService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {

    private final BookingService bookingService;
    private final UserRepository userRepository;

    public BookingController(BookingService bookingService, UserRepository userRepository) {
        this.bookingService = bookingService;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> getBookings(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int limit) {

        UUID userId = SecurityUtils.getCurrentUserId();
        String role = SecurityUtils.getCurrentUserRole();

        if (userId == null) {
            Optional<User> clientOpt = userRepository.findByEmail("client@homecare.com");
            if (clientOpt.isPresent()) {
                userId = clientOpt.get().getId();
                role = "client";
            } else {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Collections.singletonMap("error", "Non authentifié"));
            }
        }

        Map<String, Object> result = bookingService.getBookings(userId, role, status, page, limit);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getBookingById(@PathVariable String id) {
        Map<String, Object> booking = bookingService.getBookingById(id);
        if (booking == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Réservation non trouvée"));
        }
        return ResponseEntity.ok(Collections.singletonMap("booking", booking));
    }

    @PostMapping
    public ResponseEntity<?> createBooking(@RequestBody BookingRequest request) {
        UUID clientId = SecurityUtils.getCurrentUserId();
        if (clientId == null && request.getClientId() != null) {
            clientId = request.getClientId();
        }
        if (clientId == null) {
            Optional<User> clientOpt = userRepository.findByEmail("client@homecare.com");
            if (clientOpt.isPresent()) {
                clientId = clientOpt.get().getId();
            }
        }
        if (clientId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        try {
            Map<String, Object> enriched = bookingService.createBooking(clientId, request);
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Réservation créée avec succès");
            response.put("booking", enriched);
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la création de la réservation: " + e.getMessage()));
        }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(@PathVariable String id, @RequestBody StatusUpdateRequest request) {
        try {
            Map<String, Object> updated = bookingService.updateStatus(id, request.getStatus());
            Map<String, Object> response = new HashMap<>();
            response.put("message", "Statut mis à jour");
            response.put("booking", updated);
            return ResponseEntity.ok(response);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la mise à jour: " + e.getMessage()));
        }
    }
}
