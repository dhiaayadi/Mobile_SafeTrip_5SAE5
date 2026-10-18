package com.homecare.service;

import com.homecare.dto.DisputeRequest;
import com.homecare.model.Dispute;
import com.homecare.model.User;
import com.homecare.repository.DisputeRepository;
import com.homecare.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class DisputeService {

    private final DisputeRepository disputeRepository;
    private final UserRepository userRepository;

    public DisputeService(DisputeRepository disputeRepository, UserRepository userRepository) {
        this.disputeRepository = disputeRepository;
        this.userRepository = userRepository;
    }

    public Map<String, Object> getDisputes(UUID userId, String role, String status, int page, int limit) {
        List<Dispute> all;
        if ("admin".equalsIgnoreCase(role)) {
            all = disputeRepository.findAll();
        } else {
            all = disputeRepository.findByReporterId(userId);
        }

        if (status != null && !status.isBlank() && !status.equalsIgnoreCase("all")) {
            all = all.stream()
                    .filter(d -> status.equalsIgnoreCase(d.getStatus()))
                    .collect(Collectors.toList());
        }

        int total = all.size();
        int offset = Math.max(0, (page - 1) * limit);
        List<Dispute> paged = all.stream().skip(offset).limit(limit).collect(Collectors.toList());

        List<Map<String, Object>> disputes = paged.stream()
                .map(this::formatDispute)
                .collect(Collectors.toList());

        Map<String, Object> pagination = new HashMap<>();
        pagination.put("page", page);
        pagination.put("limit", limit);
        pagination.put("total", total);
        pagination.put("totalPages", (int) Math.ceil((double) total / limit));

        Map<String, Object> response = new HashMap<>();
        response.put("disputes", disputes);
        response.put("pagination", pagination);
        return response;
    }

    public Map<String, Object> getDisputeById(UUID id) {
        Optional<Dispute> opt = disputeRepository.findById(id);
        if (opt.isEmpty()) {
            return null;
        }

        Dispute d = opt.get();
        Map<String, Object> formatted = formatDispute(d);
        formatted.put("timeline", disputeRepository.getTimeline(d.getId()));
        return formatted;
    }

    public Map<String, Object> createDispute(UUID userId, DisputeRequest req) {
        if (req.getReason() == null || req.getDescription() == null) {
            throw new IllegalArgumentException("La raison et la description sont obligatoires");
        }

        User reporter = userRepository.findById(userId).orElseThrow(
                () -> new IllegalArgumentException("Utilisateur non trouvé")
        );

        Dispute d = new Dispute();
        d.setBookingId(req.getBookingId());
        d.setBookingRef(req.getBookingRef());
        d.setServiceTitle(req.getServiceTitle());
        d.setReporterId(reporter.getId());
        d.setReporterName(reporter.getName());
        d.setReporterRole(reporter.getRole());
        d.setAccusedId(req.getAccusedId());
        d.setAccusedName(req.getAccusedName());
        d.setAccusedRole(req.getAccusedRole());
        d.setReason(req.getReason());
        d.setDescription(req.getDescription());
        d.setCategory(req.getCategory());
        d.setAmount(req.getAmount());
        d.setDisputedAmount(req.getDisputedAmount());
        d.setStatus("open");

        Dispute saved = disputeRepository.save(d);
        return formatDispute(saved);
    }

    public Map<String, Object> resolveDispute(UUID id, String status, String resolution) {
        disputeRepository.resolve(id, status, resolution);
        return getDisputeById(id);
    }

    public Map<String, Object> formatDispute(Dispute d) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", d.getId().toString());
        m.put("bookingId", d.getBookingId() != null ? d.getBookingId().toString() : null);
        m.put("bookingRef", d.getBookingRef());
        m.put("serviceTitle", d.getServiceTitle());

        Map<String, Object> rep = new HashMap<>();
        rep.put("id", d.getReporterId() != null ? d.getReporterId().toString() : null);
        rep.put("name", d.getReporterName());
        rep.put("role", d.getReporterRole());
        m.put("reportedBy", rep);

        m.put("reporterName", d.getReporterName());
        m.put("reporterRole", d.getReporterRole());

        if (d.getAccusedId() != null) {
            Map<String, Object> acc = new HashMap<>();
            acc.put("id", d.getAccusedId().toString());
            acc.put("name", d.getAccusedName());
            acc.put("role", d.getAccusedRole());
            m.put("accusedParty", acc);
        }

        m.put("reason", d.getReason());
        m.put("description", d.getDescription());
        m.put("category", d.getCategory());
        m.put("status", d.getStatus());
        m.put("resolution", d.getResolution());
        m.put("amount", d.getAmount() != null ? d.getAmount().doubleValue() : null);
        m.put("disputedAmount", d.getDisputedAmount() != null ? d.getDisputedAmount().doubleValue() : null);
        m.put("photos", Collections.emptyList());
        m.put("evidenceUrls", Collections.emptyList());
        m.put("createdAt", d.getCreatedAt() != null ? d.getCreatedAt().toString() : "");
        m.put("updatedAt", d.getUpdatedAt() != null ? d.getUpdatedAt().toString() : "");
        m.put("resolvedAt", d.getResolvedAt() != null ? d.getResolvedAt().toString() : "");

        return m;
    }
}
