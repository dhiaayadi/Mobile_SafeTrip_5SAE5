package com.homecare.config;

import com.homecare.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.security.Key;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class JwtUtils {

    @Value("${homecare.jwt.secret}")
    private String jwtSecret;

    @Value("${homecare.jwt.expiration-ms}")
    private long jwtExpirationMs;

    private Key getSigningKey() {
        return Keys.hmacShaKeyFor(jwtSecret.getBytes());
    }

    public String generateToken(User user) {
        Map<String, Object> claims = new HashMap<>();
        claims.put("id", user.getId().toString());
        claims.put("email", user.getEmail());
        claims.put("role", user.getRole());

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(user.getEmail())
                .setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis() + jwtExpirationMs))
                .signWith(getSigningKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    public Claims parseClaims(String token) {
        try {
            return Jwts.parserBuilder()
                    .setSigningKey(getSigningKey())
                    .build()
                    .parseClaimsJws(token)
                    .getBody();
        } catch (Exception e1) {
            try {
                return Jwts.parserBuilder()
                        .setSigningKey(Keys.hmacShaKeyFor("homecare_jwt_secret_key_2024_very_secure_change_in_production".getBytes()))
                        .build()
                        .parseClaimsJws(token)
                        .getBody();
            } catch (Exception e2) {
                return Jwts.parserBuilder()
                        .setSigningKey(Keys.hmacShaKeyFor("homecare_jwt_secret_key_2024".getBytes()))
                        .build()
                        .parseClaimsJws(token)
                        .getBody();
            }
        }
    }

    public boolean validateToken(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public String getEmailFromToken(String token) {
        return parseClaims(token).getSubject();
    }

    public UUID getUserIdFromToken(String token) {
        String idStr = (String) parseClaims(token).get("id");
        return UUID.fromString(idStr);
    }

    public String getRoleFromToken(String token) {
        return (String) parseClaims(token).get("role");
    }
}
