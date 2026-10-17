package com.homecare.util;

import com.homecare.config.JwtAuthenticationFilter;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

public class SecurityUtils {

    public static JwtAuthenticationFilter.CustomUserDetails getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getDetails() instanceof JwtAuthenticationFilter.CustomUserDetails) {
            return (JwtAuthenticationFilter.CustomUserDetails) auth.getDetails();
        }
        return null;
    }

    public static UUID getCurrentUserId() {
        JwtAuthenticationFilter.CustomUserDetails user = getCurrentUser();
        return user != null ? user.getId() : null;
    }

    public static String getCurrentUserRole() {
        JwtAuthenticationFilter.CustomUserDetails user = getCurrentUser();
        return user != null ? user.getRole() : null;
    }
}
