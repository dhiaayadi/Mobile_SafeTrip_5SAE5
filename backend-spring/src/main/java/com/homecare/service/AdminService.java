package com.homecare.service;

import com.homecare.repository.BookingRepository;
import com.homecare.repository.ProviderRepository;
import com.homecare.repository.ReviewRepository;
import com.homecare.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final BookingRepository bookingRepository;
    private final ProviderRepository providerRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;

    private final org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    public AdminService(BookingRepository bookingRepository,
                        ProviderRepository providerRepository,
                        UserRepository userRepository,
                        ReviewRepository reviewRepository,
                        org.springframework.jdbc.core.JdbcTemplate jdbcTemplate) {
        this.bookingRepository = bookingRepository;
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> getStats() {
        // Chiffre d'affaires calculé depuis les paiements réels sous séquestre ou libérés
        Double paymentRevenue = null;
        try {
            paymentRevenue = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status IN ('held', 'released')",
                    Double.class
            );
        } catch (Exception ignored) {}

        double totalRevenue = (paymentRevenue != null && paymentRevenue > 0)
                ? paymentRevenue
                : bookingRepository.sumTotalRevenueCompleted();

        int totalBookings = bookingRepository.countTotal();
        int activeProviders = providerRepository.countVerified();
        int activeClients = userRepository.countByRole("client");
        int cancelled = bookingRepository.countByStatus("cancelled");

        double cancelRate = (totalBookings > 0) ? ((double) cancelled / totalBookings) * 100 : 0.0;
        cancelRate = Math.round(cancelRate * 10.0) / 10.0;

        double avgRating = reviewRepository.getAvgRating();
        List<Map<String, Object>> topCategories = bookingRepository.getTopCategories();

        // Évolution des revenus mensuels depuis payments / transactions
        List<Map<String, Object>> revenueByMonth = null;
        try {
            String sqlMonth = """
                SELECT TO_CHAR(created_at, 'YYYY-MM') as month, COALESCE(SUM(amount), 0) as revenue
                FROM payments
                WHERE status IN ('held', 'released')
                GROUP BY TO_CHAR(created_at, 'YYYY-MM')
                ORDER BY month ASC
            """;
            List<Map<String, Object>> pMonths = jdbcTemplate.query(sqlMonth, (rs, rowNum) -> {
                Map<String, Object> m = new HashMap<>();
                m.put("month", rs.getString("month"));
                m.put("revenue", rs.getDouble("revenue"));
                return m;
            });
            if (pMonths != null && !pMonths.isEmpty()) {
                revenueByMonth = pMonths;
            }
        } catch (Exception ignored) {}

        if (revenueByMonth == null || revenueByMonth.isEmpty()) {
            revenueByMonth = bookingRepository.getRevenueByMonth();
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalRevenue", totalRevenue);
        stats.put("totalBookings", totalBookings);
        stats.put("activeProviders", activeProviders);
        stats.put("activeClients", activeClients);
        stats.put("cancelRate", cancelRate);
        stats.put("avgRating", avgRating);
        stats.put("topCategories", topCategories);
        stats.put("revenueByMonth", revenueByMonth);

        return stats;
    }
}
