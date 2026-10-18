package com.homecare.controller;

import com.homecare.model.User;
import com.homecare.repository.UserRepository;
import com.homecare.service.AdminService;
import com.homecare.service.AuthService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final UserRepository userRepository;
    private final AuthService authService;

    public AdminController(AdminService adminService, UserRepository userRepository, AuthService authService) {
        this.adminService = adminService;
        this.userRepository = userRepository;
        this.authService = authService;
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getStats() {
        String role = SecurityUtils.getCurrentUserRole();
        if (role != null && !"admin".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Accès refusé. Rôle administrateur requis."));
        }

        Map<String, Object> stats = adminService.getStats();
        return ResponseEntity.ok(Collections.singletonMap("stats", stats));
    }

    @GetMapping("/users")
    public ResponseEntity<?> getUsers() {
        List<User> users = userRepository.findAll();
        List<Map<String, Object>> list = users.stream().map(authService::formatUserMap).toList();
        return ResponseEntity.ok(Collections.singletonMap("users", list));
    }
}
