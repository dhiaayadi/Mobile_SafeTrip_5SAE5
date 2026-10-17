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

    public AdminService(BookingRepository bookingRepository,
                        ProviderRepository providerRepository,
                        UserRepository userRepository,
                        ReviewRepository reviewRepository) {
        this.bookingRepository = bookingRepository;
        this.providerRepository = providerRepository;
        this.userRepository = userRepository;
        this.reviewRepository = reviewRepository;
    }

    public Map<String, Object> getStats() {
        double totalRevenue = bookingRepository.sumTotalRevenueCompleted();
        int totalBookings = bookingRepository.countTotal();
        int activeProviders = providerRepository.countVerified();
        int activeClients = userRepository.countByRole("client");
        int cancelled = bookingRepository.countByStatus("cancelled");

        double cancelRate = (totalBookings > 0) ? ((double) cancelled / totalBookings) * 100 : 0.0;
        cancelRate = Math.round(cancelRate * 10.0) / 10.0;

        double avgRating = reviewRepository.getAvgRating();
        List<Map<String, Object>> topCategories = bookingRepository.getTopCategories();
        List<Map<String, Object>> revenueByMonth = bookingRepository.getRevenueByMonth();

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
