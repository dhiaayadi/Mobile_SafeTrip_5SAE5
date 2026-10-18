package com.homecare.service;

import com.homecare.config.JwtUtils;
import com.homecare.dto.AuthRequest;
import com.homecare.dto.RegisterRequest;
import com.homecare.model.Provider;
import com.homecare.model.User;
import com.homecare.repository.ProviderRepository;
import com.homecare.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;

    public AuthService(UserRepository userRepository,
                       ProviderRepository providerRepository,
                       PasswordEncoder passwordEncoder,
                       JwtUtils jwtUtils) {
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtils = jwtUtils;
    }

    public Map<String, Object> login(AuthRequest request) {
        Optional<User> userOpt = userRepository.findByEmail(request.getEmail());

        if (userOpt.isEmpty()) {
            throw new IllegalArgumentException("Identifiants incorrects");
        }

        User user = userOpt.get();

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new IllegalArgumentException("Identifiants incorrects");
        }

        String token = jwtUtils.generateToken(user);

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", formatUserMap(user));
        return response;
    }

    public Map<String, Object> register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new IllegalArgumentException("Un compte existe déjà avec cette adresse email");
        }

        String role = "prestataire".equalsIgnoreCase(request.getRole()) || "provider".equalsIgnoreCase(request.getRole())
                ? "prestataire" : "client";

        User user = new User();
        user.setId(UUID.randomUUID());
        user.setFirstName(request.getFirstName());
        user.setLastName(request.getLastName());
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setRole(role);
        user.setIsVerified(true);
        user.setAddressStreet(request.getAddressStreet());
        user.setAddressCity(request.getAddressCity());
        user.setAddressPostalCode(request.getAddressPostalCode());
        user.setAddressCountry("Tunisie");

        userRepository.save(user);

        // If provider, create entry in providers table
        if ("prestataire".equals(role)) {
            Provider p = new Provider();
            p.setId(user.getId());
            p.setBusinessName(request.getCompanyName() != null ? request.getCompanyName() : user.getName() + " Services");
            p.setTitle("Artisan Professionnel Certifié");
            p.setHourlyRate(request.getHourlyRate() != null ? request.getHourlyRate() : BigDecimal.valueOf(50.0));
            p.setRating(BigDecimal.valueOf(5.0));
            p.setReviewsCount(0);
            p.setCompletedJobs(0);
            p.setStatus("verified");
            p.setLocationCity(request.getAddressCity() != null ? request.getAddressCity() : "Tunis");
            p.setSpecialty(request.getSpecialties() != null && !request.getSpecialties().isEmpty()
                    ? request.getSpecialties().get(0) : "Plomberie");

            providerRepository.save(p);
        }

        String token = jwtUtils.generateToken(user);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Inscription réussie");
        response.put("token", token);
        response.put("user", formatUserMap(user));
        return response;
    }

    public Map<String, Object> formatUserMap(User user) {
        Map<String, Object> u = new HashMap<>();
        u.put("id", user.getId().toString());
        u.put("firstName", user.getFirstName());
        u.put("lastName", user.getLastName());
        u.put("name", user.getName());
        u.put("email", user.getEmail());
        u.put("phone", user.getPhone());
        u.put("role", user.getRole());
        u.put("avatar", user.getAvatarUrl());
        u.put("avatarUrl", user.getAvatarUrl());
        u.put("isVerified", user.getIsVerified());

        Map<String, String> address = new HashMap<>();
        address.put("street", user.getAddressStreet());
        address.put("city", user.getAddressCity());
        address.put("postalCode", user.getAddressPostalCode());
        address.put("country", user.getAddressCountry());
        u.put("address", address);

        Map<String, Object> notifications = new HashMap<>();
        notifications.put("push", user.getNotifPush() != null ? user.getNotifPush() : true);
        notifications.put("email", user.getNotifEmail() != null ? user.getNotifEmail() : true);
        notifications.put("sms", user.getNotifSms() != null ? user.getNotifSms() : false);
        u.put("notifications", notifications);
        u.put("createdAt", user.getCreatedAt() != null ? user.getCreatedAt().toString() : "");

        return u;
    }
}
