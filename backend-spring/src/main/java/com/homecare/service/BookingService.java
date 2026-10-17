package com.homecare.service;

import com.homecare.dto.BookingRequest;
import com.homecare.model.Booking;
import com.homecare.model.Provider;
import com.homecare.model.User;
import com.homecare.repository.BookingRepository;
import com.homecare.repository.ProviderRepository;
import com.homecare.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final ProviderRepository providerRepository;

    public BookingService(BookingRepository bookingRepository,
                          UserRepository userRepository,
                          ProviderRepository providerRepository) {
        this.bookingRepository = bookingRepository;
        this.userRepository = userRepository;
        this.providerRepository = providerRepository;
    }

    public Map<String, Object> getBookings(UUID userId, String role, String status, int page, int limit) {
        List<Booking> all;
        if ("admin".equalsIgnoreCase(role)) {
            all = bookingRepository.findAll();
        } else if ("prestataire".equalsIgnoreCase(role) || "provider".equalsIgnoreCase(role)) {
            all = bookingRepository.findByProviderId(userId);
        } else {
            all = bookingRepository.findByClientId(userId);
        }

        if (status != null && !status.isBlank() && !status.equalsIgnoreCase("all")) {
            all = all.stream()
                    .filter(b -> status.equalsIgnoreCase(b.getStatus()))
                    .collect(Collectors.toList());
        }

        int total = all.size();
        int offset = Math.max(0, (page - 1) * limit);
        List<Booking> paged = all.stream().skip(offset).limit(limit).collect(Collectors.toList());

        List<Map<String, Object>> bookings = paged.stream()
                .map(this::enrichBooking)
                .collect(Collectors.toList());

        Map<String, Object> pagination = new HashMap<>();
        pagination.put("page", page);
        pagination.put("limit", limit);
        pagination.put("total", total);
        pagination.put("totalPages", (int) Math.ceil((double) total / limit));

        Map<String, Object> response = new HashMap<>();
        response.put("bookings", bookings);
        response.put("pagination", pagination);
        return response;
    }

    public Map<String, Object> getBookingById(String idOrRef) {
        Optional<Booking> opt = bookingRepository.findByIdOrRef(idOrRef);
        if (opt.isEmpty()) {
            return null;
        }

        Booking b = opt.get();
        Map<String, Object> enriched = enrichBooking(b);
        List<Map<String, Object>> timeline = bookingRepository.getTimeline(b.getId());
        enriched.put("timeline", timeline);
        return enriched;
    }

    public Map<String, Object> createBooking(UUID clientId, BookingRequest req) {
        if (req.getServiceCategory() == null || req.getDescription() == null || req.getAddress() == null) {
            throw new IllegalArgumentException("Catégorie, description et adresse sont obligatoires");
        }

        Booking b = new Booking();
        b.setClientId(clientId);
        b.setProviderId(req.getProviderId());
        b.setServiceCategory(req.getServiceCategory());
        b.setServiceIcon(req.getServiceIcon() != null ? req.getServiceIcon() : "🔧");
        b.setDescription(req.getDescription());
        b.setUrgency(req.getUrgency() != null ? req.getUrgency() : "normal");
        b.setScheduledDate(req.getScheduledDate());
        b.setScheduledTime(req.getScheduledTime());
        b.setAddress(req.getAddress());
        b.setNotes(req.getNotes());
        b.setBasePrice(req.getBasePrice() != null ? req.getBasePrice() : BigDecimal.ZERO);
        b.setUrgencyFee(req.getUrgencyFee() != null ? req.getUrgencyFee() : BigDecimal.ZERO);
        b.setPlatformFee(req.getPlatformFee() != null ? req.getPlatformFee() : BigDecimal.ZERO);
        b.setDiscount(req.getDiscount() != null ? req.getDiscount() : BigDecimal.ZERO);
        b.setTotal(req.getTotal() != null ? req.getTotal() : BigDecimal.ZERO);
        b.setStatus("pending");

        Booking saved = bookingRepository.save(b);
        return enrichBooking(saved);
    }

    public Map<String, Object> updateStatus(String idOrRef, String status) {
        Optional<Booking> opt = bookingRepository.findByIdOrRef(idOrRef);
        if (opt.isEmpty()) {
            throw new IllegalArgumentException("Réservation non trouvée");
        }

        Booking b = opt.get();
        bookingRepository.updateStatus(b.getId(), status);

        // Fetch updated booking
        Booking updated = bookingRepository.findByIdOrRef(b.getId().toString()).orElse(b);
        return enrichBooking(updated);
    }

    public Map<String, Object> enrichBooking(Booking b) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", b.getId().toString());
        map.put("referenceNumber", b.getReferenceNumber());
        map.put("status", b.getStatus());
        map.put("serviceCategory", b.getServiceCategory());
        map.put("serviceIcon", b.getServiceIcon());
        map.put("description", b.getDescription());
        map.put("urgency", b.getUrgency());
        map.put("scheduledDate", b.getScheduledDate());
        map.put("scheduledTime", b.getScheduledTime());
        map.put("createdAt", b.getCreatedAt() != null ? b.getCreatedAt().toString() : "");
        map.put("address", b.getAddress());
        map.put("notes", b.getNotes());

        // Client info
        Map<String, Object> clientMap = new HashMap<>();
        if (b.getClientId() != null) {
            Optional<User> clientOpt = userRepository.findById(b.getClientId());
            if (clientOpt.isPresent()) {
                User c = clientOpt.get();
                clientMap.put("id", c.getId().toString());
                clientMap.put("name", c.getName());
                clientMap.put("phone", c.getPhone());
                clientMap.put("address", c.getAddressStreet() != null ? c.getAddressStreet() : b.getAddress());
                clientMap.put("avatarUrl", c.getAvatarUrl());
            }
        }
        map.put("client", clientMap);

        // Provider info
        if (b.getProviderId() != null) {
            Optional<Provider> provOpt = providerRepository.findById(b.getProviderId());
            if (provOpt.isPresent()) {
                Provider p = provOpt.get();
                Map<String, Object> provMap = new HashMap<>();
                provMap.put("id", p.getId().toString());
                provMap.put("name", p.getName());
                provMap.put("title", p.getTitle());
                provMap.put("phone", p.getPhone());
                provMap.put("avatarUrl", p.getAvatarUrl());
                provMap.put("rating", p.getRating() != null ? p.getRating().doubleValue() : 5.0);
                provMap.put("reviewsCount", p.getReviewsCount() != null ? p.getReviewsCount() : 0);
                provMap.put("hourlyRate", p.getHourlyRate() != null ? p.getHourlyRate().doubleValue() : 50.0);
                map.put("provider", provMap);
            }
        }

        // Pricing
        Map<String, Object> pricing = new HashMap<>();
        pricing.put("basePrice", b.getBasePrice() != null ? b.getBasePrice().doubleValue() : 0.0);
        pricing.put("urgencyFee", b.getUrgencyFee() != null ? b.getUrgencyFee().doubleValue() : 0.0);
        pricing.put("platformFee", b.getPlatformFee() != null ? b.getPlatformFee().doubleValue() : 0.0);
        pricing.put("discount", b.getDiscount() != null ? b.getDiscount().doubleValue() : 0.0);
        pricing.put("total", b.getTotal() != null ? b.getTotal().doubleValue() : 0.0);
        map.put("pricing", pricing);

        return map;
    }
}
