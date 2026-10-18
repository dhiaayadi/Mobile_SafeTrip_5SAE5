package com.homecare.repository;

import com.homecare.model.User;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public class UserRepository {

    private final JdbcTemplate jdbcTemplate;

    public UserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<User> userRowMapper = (ResultSet rs, int rowNum) -> {
        User user = new User();
        user.setId((UUID) rs.getObject("id"));
        user.setFirstName(rs.getString("first_name"));
        user.setLastName(rs.getString("last_name"));
        user.setEmail(rs.getString("email"));
        user.setPhone(rs.getString("phone"));
        user.setPasswordHash(rs.getString("password_hash"));
        user.setRole(rs.getString("role"));
        user.setAvatarUrl(rs.getString("avatar_url"));
        user.setIsVerified(rs.getBoolean("is_verified"));
        user.setAddressStreet(rs.getString("address_street"));
        user.setAddressCity(rs.getString("address_city"));
        user.setAddressPostalCode(rs.getString("address_postal_code"));
        user.setAddressCountry(rs.getString("address_country"));
        try {
            user.setNotifPush(rs.getBoolean("notif_push"));
            user.setNotifEmail(rs.getBoolean("notif_email"));
            user.setNotifSms(rs.getBoolean("notif_sms"));
        } catch (Exception ignored) {}
        user.setCreatedAt(rs.getObject("created_at", OffsetDateTime.class));
        return user;
    };

    public Optional<User> findByEmail(String email) {
        String sql = "SELECT * FROM users WHERE email = ?";
        try {
            User user = jdbcTemplate.queryForObject(sql, userRowMapper, email.toLowerCase().trim());
            return Optional.ofNullable(user);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public Optional<User> findById(UUID id) {
        String sql = "SELECT * FROM users WHERE id = ?";
        try {
            User user = jdbcTemplate.queryForObject(sql, userRowMapper, id);
            return Optional.ofNullable(user);
        } catch (EmptyResultDataAccessException e) {
            return Optional.empty();
        }
    }

    public User save(User user) {
        if (user.getId() == null) {
            user.setId(UUID.randomUUID());
        }

        String sql = """
            INSERT INTO users (
                id, first_name, last_name, email, phone, password_hash,
                role, avatar_url, is_verified, address_street, address_city,
                address_postal_code, address_country, created_at, updated_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?,
                ?::user_role, ?, ?, ?, ?,
                ?, ?, NOW(), NOW()
            )
        """;

        jdbcTemplate.update(
                sql,
                user.getId(),
                user.getFirstName(),
                user.getLastName(),
                user.getEmail().toLowerCase().trim(),
                user.getPhone(),
                user.getPasswordHash(),
                user.getRole(),
                user.getAvatarUrl(),
                user.getIsVerified() != null ? user.getIsVerified() : false,
                user.getAddressStreet(),
                user.getAddressCity(),
                user.getAddressPostalCode(),
                user.getAddressCountry() != null ? user.getAddressCountry() : "Tunisie"
        );

        return user;
    }

    public int countByRole(String role) {
        String sql = "SELECT COUNT(*) FROM users WHERE role = ?::user_role";
        Integer count = jdbcTemplate.queryForObject(sql, Integer.class, role);
        return count != null ? count : 0;
    }

    public void updateProfile(UUID id, String firstName, String lastName, String phone, String avatarUrl,
                              String street, String city, String postalCode,
                              Boolean notifPush, Boolean notifEmail, Boolean notifSms) {
        String sql = """
            UPDATE users SET
                first_name = COALESCE(?, first_name),
                last_name = COALESCE(?, last_name),
                phone = COALESCE(?, phone),
                avatar_url = COALESCE(?, avatar_url),
                address_street = COALESCE(?, address_street),
                address_city = COALESCE(?, address_city),
                address_postal_code = COALESCE(?, address_postal_code),
                notif_push = COALESCE(?, notif_push),
                notif_email = COALESCE(?, notif_email),
                notif_sms = COALESCE(?, notif_sms),
                updated_at = NOW()
            WHERE id = ?
        """;
        jdbcTemplate.update(sql, firstName, lastName, phone, avatarUrl, street, city, postalCode, notifPush, notifEmail, notifSms, id);
    }

    public void updatePassword(UUID id, String newPasswordHash) {
        String sql = "UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?";
        jdbcTemplate.update(sql, newPasswordHash, id);
    }

    public void deleteById(UUID id) {
        String sql = "DELETE FROM users WHERE id = ?";
        jdbcTemplate.update(sql, id);
    }

    public java.util.List<User> findAll() {
        String sql = "SELECT * FROM users ORDER BY created_at DESC";
        return jdbcTemplate.query(sql, userRowMapper);
    }
}
