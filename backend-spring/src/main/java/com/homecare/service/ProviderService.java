package com.homecare.service;

import com.homecare.model.Provider;
import com.homecare.repository.ProviderRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProviderService {

    private final ProviderRepository providerRepository;

    public ProviderService(ProviderRepository providerRepository) {
        this.providerRepository = providerRepository;
    }

    public List<Map<String, Object>> getVerifiedProviders(String specialty, String city, Double minRating, String search) {
        List<Provider> list = providerRepository.findAllVerified();

        return list.stream()
                .filter(p -> {
                    if (specialty != null && !specialty.isBlank() && !specialty.equalsIgnoreCase("all")) {
                        if (p.getSpecialty() == null || !p.getSpecialty().toLowerCase().contains(specialty.toLowerCase())) {
                            return false;
                        }
                    }
                    if (city != null && !city.isBlank()) {
                        if (p.getLocationCity() == null || !p.getLocationCity().toLowerCase().contains(city.toLowerCase())) {
                            return false;
                        }
                    }
                    if (minRating != null) {
                        if (p.getRating() == null || p.getRating().doubleValue() < minRating) {
                            return false;
                        }
                    }
                    if (search != null && !search.isBlank()) {
                        String s = search.toLowerCase();
                        boolean matchName = p.getName().toLowerCase().contains(s);
                        boolean matchBiz = p.getBusinessName() != null && p.getBusinessName().toLowerCase().contains(s);
                        boolean matchSpec = p.getSpecialty() != null && p.getSpecialty().toLowerCase().contains(s);
                        if (!matchName && !matchBiz && !matchSpec) {
                            return false;
                        }
                    }
                    return true;
                })
                .map(this::formatProvider)
                .collect(Collectors.toList());
    }

    public Map<String, Object> getProviderById(UUID id) {
        Optional<Provider> opt = providerRepository.findById(id);
        return opt.map(this::formatProvider).orElse(null);
    }

    public Map<String, Object> formatProvider(Provider p) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", p.getId().toString());
        m.put("firstName", p.getFirstName());
        m.put("lastName", p.getLastName());
        m.put("name", p.getName());
        m.put("email", p.getEmail());
        m.put("phone", p.getPhone());
        m.put("role", "prestataire");
        m.put("avatar", p.getAvatarUrl());
        m.put("avatarUrl", p.getAvatarUrl());
        m.put("isVerified", p.getIsVerified());
        m.put("businessName", p.getBusinessName());
        m.put("title", p.getTitle() != null ? p.getTitle() : "Artisan Professionnel");
        m.put("bio", p.getBio());
        m.put("specialty", p.getSpecialty());
        m.put("specialties", Collections.singletonList(p.getSpecialty() != null ? p.getSpecialty() : "Plomberie"));
        m.put("hourlyRate", p.getHourlyRate() != null ? p.getHourlyRate().doubleValue() : 50.0);
        m.put("rating", p.getRating() != null ? p.getRating().doubleValue() : 5.0);
        m.put("reviewsCount", p.getReviewsCount() != null ? p.getReviewsCount() : 0);
        m.put("trustScore", 95.0);
        m.put("responseTime", "15 min");
        m.put("completedJobs", p.getCompletedJobs() != null ? p.getCompletedJobs() : 0);
        m.put("status", p.getStatus());
        m.put("badges", Arrays.asList("Vérifié", "Top Pro"));
        m.put("verified", "verified".equals(p.getStatus()));

        Map<String, Object> loc = new HashMap<>();
        loc.put("city", p.getLocationCity() != null ? p.getLocationCity() : "Tunis");
        m.put("location", loc);

        return m;
    }

    public boolean updateProviderBio(UUID id, String bio, String title) {
        return providerRepository.updateBio(id, bio, title) > 0;
    }
}
