package com.homecare.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public class LoginHistoryRepository {

    private final JdbcTemplate jdbc;

    public LoginHistoryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void save(String email, String ip, String userAgent,
                     boolean success, Integer riskScore, String riskLevel) {
        jdbc.update(
            "INSERT INTO login_history (email, ip, user_agent, success, risk_score, risk_level) " +
            "VALUES (?, ?, ?, ?, ?, ?)",
            email, ip, userAgent, success, riskScore, riskLevel);
    }

    /** Échecs de connexion pour cet email pendant les N dernières minutes. */
    public int countRecentFailures(String email, int minutes) {
        Integer n = jdbc.queryForObject(
            "SELECT COUNT(*) FROM login_history " +
            "WHERE email = ? AND success = false AND created_at > NOW() - make_interval(mins => ?)",
            Integer.class, email, minutes);
        return n == null ? 0 : n;
    }

    public int countSuccesses(String email) {
        Integer n = jdbc.queryForObject(
            "SELECT COUNT(*) FROM login_history WHERE email = ? AND success = true",
            Integer.class, email);
        return n == null ? 0 : n;
    }

    public boolean hasSuccessWithIp(String email, String ip) {
        Integer n = jdbc.queryForObject(
            "SELECT COUNT(*) FROM login_history WHERE email = ? AND success = true AND ip = ?",
            Integer.class, email, ip);
        return n != null && n > 0;
    }

    public boolean hasSuccessWithAgent(String email, String userAgent) {
        Integer n = jdbc.queryForObject(
            "SELECT COUNT(*) FROM login_history WHERE email = ? AND success = true AND user_agent = ?",
            Integer.class, email, userAgent);
        return n != null && n > 0;
    }

    /** Heures écoulées depuis la dernière connexion réussie (null si aucune). */
    public Double hoursSinceLastSuccess(String email) {
        List<Double> r = jdbc.query(
            "SELECT EXTRACT(EPOCH FROM (NOW() - MAX(created_at))) / 3600.0 " +
            "FROM login_history WHERE email = ? AND success = true",
            (rs, i) -> {
                double v = rs.getDouble(1);
                return rs.wasNull() ? null : v;
            }, email);
        return r.isEmpty() ? null : r.get(0);
    }
}
