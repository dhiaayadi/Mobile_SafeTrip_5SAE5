package com.safetrip.module4.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

/**
 * JWT utility class that validates tokens issued by the Node.js backend.
 * Uses the SAME secret key and HS256 algorithm as the Node.js server.
 */
@Component
public class JwtUtil {

    private final SecretKey secretKey;

    public JwtUtil(@Value("${jwt.secret}") String secret) {
        this.secretKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    /**
     * Parse and validate a JWT token issued by Node.js backend.
     * @param token the JWT string (without "Bearer " prefix)
     * @return Claims if valid
     * @throws Exception if token is invalid or expired
     */
    public Claims parseToken(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Extract user ID from JWT claims.
     * The Node.js backend stores it as the "id" claim (UUID string).
     */
    public String getUserId(Claims claims) {
        return claims.get("id", String.class);
    }

    /**
     * Extract email from JWT claims.
     */
    public String getEmail(Claims claims) {
        return claims.get("email", String.class);
    }

    /**
     * Extract full name from JWT claims.
     */
    public String getFullName(Claims claims) {
        return claims.get("fullName", String.class);
    }

    /**
     * Validate token and return true if valid and not expired.
     */
    public boolean isTokenValid(String token) {
        try {
            parseToken(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
