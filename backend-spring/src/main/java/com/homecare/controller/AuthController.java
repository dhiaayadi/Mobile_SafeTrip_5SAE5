package com.homecare.controller;

import com.homecare.dto.AuthRequest;
import com.homecare.dto.RegisterRequest;
import com.homecare.model.User;
import com.homecare.repository.LoginHistoryRepository;
import com.homecare.repository.UserRepository;
import com.homecare.service.AuthService;
import com.homecare.service.LoginRiskService;
import com.homecare.util.SecurityUtils;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final UserRepository userRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final LoginRiskService loginRiskService;
    private final LoginHistoryRepository loginHistoryRepository;

    public AuthController(AuthService authService, UserRepository userRepository,
                          org.springframework.security.crypto.password.PasswordEncoder passwordEncoder,
                          LoginRiskService loginRiskService,
                          LoginHistoryRepository loginHistoryRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.loginRiskService = loginRiskService;
        this.loginHistoryRepository = loginHistoryRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest request, HttpServletRequest http) {
        String email = request.getEmail() == null ? "" : request.getEmail().trim().toLowerCase();
        String ip = clientIp(http);
        String ua = http.getHeader("User-Agent");

        // 1. Variables calculées AVANT d'enregistrer cette tentative
        Map<String, Object> features = loginRiskService.buildFeatures(
                email, ip, ua, parseIntOrNull(http.getHeader("X-Demo-Hour")));

        try {
            // 2. Vérification classique (BCrypt) : lève IllegalArgumentException si faux
            Map<String, Object> result = authService.login(request);

            // 3. Analyse IA du contexte de connexion
            Map<String, Object> risk = loginRiskService.evaluate(features);
            String level = String.valueOf(risk.get("level"));
            Integer score = risk.get("riskScore") instanceof Number n ? n.intValue() : null;

            // 4. Décision
            if ("high".equals(level)) {
                loginHistoryRepository.save(email, ip, ua, false, score, level);
                Map<String, Object> body = new HashMap<>();
                body.put("error", "Connexion bloquée par mesure de sécurité. "
                        + "Réessayez dans quelques minutes ou depuis votre appareil habituel.");
                body.put("risk", risk);
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
            }

            loginHistoryRepository.save(email, ip, ua, true, score, level);
            result.put("risk", risk);                 // low / medium / unknown
            return ResponseEntity.ok(result);

        } catch (IllegalArgumentException e) {
            loginHistoryRepository.save(email, ip, ua, false, null, null);
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la connexion"));
        }
    }

    // Attention : X-Forwarded-For est falsifiable. En production, ne l'utiliser
    // que derrière un proxy de confiance. Ici il sert à simuler des IP en démo.
    private String clientIp(HttpServletRequest r) {
        String xff = r.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            return xff.split(",")[0].trim();
        }
        return r.getRemoteAddr();
    }

    private Integer parseIntOrNull(String s) {
        try {
            return s == null ? null : Integer.valueOf(s.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest request) {
        try {
            Map<String, Object> result = authService.register(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de l'inscription: " + e.getMessage()));
        }
    }

    @GetMapping("/me")
    public ResponseEntity<?> me() {
        UUID userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Utilisateur non trouvé"));
        }

        return ResponseEntity.ok(Collections.singletonMap("user", authService.formatUserMap(userOpt.get())));
    }

    @PostMapping("/change-password")
    public ResponseEntity<?> changePassword(@RequestBody Map<String, String> body) {
        UUID userId = SecurityUtils.getCurrentUserId();
        if (userId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Collections.singletonMap("error", "Non authentifié"));
        }

        String currentPassword = body.get("currentPassword");
        String newPassword = body.get("newPassword");

        if (currentPassword == null || newPassword == null || newPassword.length() < 8) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Données invalides. Le mot de passe doit comporter au moins 8 caractères."));
        }

        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", "Utilisateur non trouvé"));
        }

        User user = userOpt.get();
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Mot de passe actuel incorrect"));
        }

        userRepository.updatePassword(userId, passwordEncoder.encode(newPassword));
        return ResponseEntity.ok(Collections.singletonMap("message", "Mot de passe modifié avec succès"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(Collections.singletonMap("message", "Si cette adresse existe, un email a été envoyé."));
    }
}