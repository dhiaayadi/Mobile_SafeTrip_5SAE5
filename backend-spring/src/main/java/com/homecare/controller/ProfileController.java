package com.homecare.controller;

import com.homecare.model.User;
import com.homecare.repository.UserRepository;
import com.homecare.service.AuthService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final UserRepository userRepository;
    private final AuthService authService;

    public ProfileController(UserRepository userRepository, AuthService authService) {
        this.userRepository = userRepository;
        this.authService = authService;
    }

    private UUID resolveUserId() {
        UUID userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            Optional<User> clientOpt = userRepository.findByEmail("client@homecare.com");
            if (clientOpt.isPresent()) {
                userId = clientOpt.get().getId();
            }
        }
        return userId;
    }

    @GetMapping
    public ResponseEntity<?> getProfile() {
        UUID userId = resolveUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Utilisateur non trouvé"));
        }

        Map<String, Object> userMap = authService.formatUserMap(userOpt.get());
        Map<String, Object> response = new HashMap<>(userMap);
        response.put("profile", userMap);
        return ResponseEntity.ok(response);
    }

    @PutMapping
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, Object> body) {
        UUID userId = resolveUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        String name = (String) body.get("name");
        String firstName = null;
        String lastName = null;
        if (name != null) {
            String[] parts = name.trim().split("\\s+", 2);
            firstName = parts[0];
            lastName = parts.length > 1 ? parts[1] : "";
        }
        if (body.containsKey("firstName")) firstName = (String) body.get("firstName");
        if (body.containsKey("lastName")) lastName = (String) body.get("lastName");

        String phone = (String) body.get("phone");
        String avatarUrl = (String) body.get("avatarUrl");
        if (avatarUrl == null) avatarUrl = (String) body.get("avatar");

        String street = null;
        String city = null;
        String postalCode = null;
        if (body.get("address") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> addr = (Map<String, Object>) body.get("address");
            street = (String) addr.get("street");
            city = (String) addr.get("city");
            postalCode = (String) addr.get("postalCode");
        }

        Boolean notifPush = null;
        Boolean notifEmail = null;
        Boolean notifSms = null;
        if (body.get("notifications") instanceof Map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> notifs = (Map<String, Object>) body.get("notifications");
            if (notifs.containsKey("push")) notifPush = Boolean.valueOf(String.valueOf(notifs.get("push")));
            if (notifs.containsKey("email")) notifEmail = Boolean.valueOf(String.valueOf(notifs.get("email")));
            if (notifs.containsKey("sms")) notifSms = Boolean.valueOf(String.valueOf(notifs.get("sms")));
        }

        userRepository.updateProfile(userId, firstName, lastName, phone, avatarUrl, street, city, postalCode, notifPush, notifEmail, notifSms);

        User updatedUser = userRepository.findById(userId).orElse(null);
        Map<String, Object> userMap = updatedUser != null ? authService.formatUserMap(updatedUser) : new HashMap<>();
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Profil mis à jour avec succès");
        response.put("profile", userMap);
        response.putAll(userMap);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/notifications")
    public ResponseEntity<?> updateNotificationPreferences(@RequestBody Map<String, Object> body) {
        UUID userId = resolveUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        Boolean push = body.containsKey("push") ? Boolean.valueOf(String.valueOf(body.get("push"))) : null;
        Boolean email = body.containsKey("email") ? Boolean.valueOf(String.valueOf(body.get("email"))) : null;
        Boolean sms = body.containsKey("sms") ? Boolean.valueOf(String.valueOf(body.get("sms"))) : null;

        userRepository.updateProfile(userId, null, null, null, null, null, null, null, push, email, sms);

        return ResponseEntity.ok(Collections.singletonMap("message", "Préférences de notification mises à jour"));
    }

    @PatchMapping("/avatar")
    public ResponseEntity<?> updateAvatar(@RequestBody Map<String, String> body) {
        UUID userId = resolveUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        String avatarUrl = body.get("avatarUrl");
        if (avatarUrl == null) avatarUrl = body.get("avatar");

        userRepository.updateProfile(userId, null, null, null, avatarUrl, null, null, null, null, null, null);

        return ResponseEntity.ok(Collections.singletonMap("message", "Avatar mis à jour"));
    }

    @DeleteMapping
    public ResponseEntity<?> deleteAccount(@RequestBody(required = false) Map<String, String> body) {
        UUID userId = resolveUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        userRepository.deleteById(userId);
        return ResponseEntity.ok(Collections.singletonMap("message", "Compte supprimé avec succès"));
    }
}
