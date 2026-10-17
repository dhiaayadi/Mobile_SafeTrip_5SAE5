package com.homecare.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class Booking {
    private UUID id;
    private String referenceNumber;
    private UUID clientId;
    private UUID providerId;
    private String serviceCategory;
    private String serviceIcon;
    private String description;
    private String urgency;
    private LocalDate scheduledDate;
    private String scheduledTime;
    private String address;
    private String notes;
    private String status;
    private BigDecimal basePrice;
    private BigDecimal urgencyFee;
    private BigDecimal platformFee;
    private BigDecimal discount;
    private BigDecimal total;
    private OffsetDateTime createdAt;

    // Enriched fields for API responses
    private Map<String, Object> client;
    private Map<String, Object> provider;
    private Map<String, Object> pricing;
    private List<Map<String, Object>> timeline;

    public Booking() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public String getReferenceNumber() { return referenceNumber; }
    public void setReferenceNumber(String referenceNumber) { this.referenceNumber = referenceNumber; }

    public UUID getClientId() { return clientId; }
    public void setClientId(UUID clientId) { this.clientId = clientId; }

    public UUID getProviderId() { return providerId; }
    public void setProviderId(UUID providerId) { this.providerId = providerId; }

    public String getServiceCategory() { return serviceCategory; }
    public void setServiceCategory(String serviceCategory) { this.serviceCategory = serviceCategory; }

    public String getServiceIcon() { return serviceIcon; }
    public void setServiceIcon(String serviceIcon) { this.serviceIcon = serviceIcon; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getUrgency() { return urgency; }
    public void setUrgency(String urgency) { this.urgency = urgency; }

    public LocalDate getScheduledDate() { return scheduledDate; }
    public void setScheduledDate(LocalDate scheduledDate) { this.scheduledDate = scheduledDate; }

    public String getScheduledTime() { return scheduledTime; }
    public void setScheduledTime(String scheduledTime) { this.scheduledTime = scheduledTime; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public BigDecimal getBasePrice() { return basePrice; }
    public void setBasePrice(BigDecimal basePrice) { this.basePrice = basePrice; }

    public BigDecimal getUrgencyFee() { return urgencyFee; }
    public void setUrgencyFee(BigDecimal urgencyFee) { this.urgencyFee = urgencyFee; }

    public BigDecimal getPlatformFee() { return platformFee; }
    public void setPlatformFee(BigDecimal platformFee) { this.platformFee = platformFee; }

    public BigDecimal getDiscount() { return discount; }
    public void setDiscount(BigDecimal discount) { this.discount = discount; }

    public BigDecimal getTotal() { return total; }
    public void setTotal(BigDecimal total) { this.total = total; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }

    public Map<String, Object> getClient() { return client; }
    public void setClient(Map<String, Object> client) { this.client = client; }

    public Map<String, Object> getProvider() { return provider; }
    public void setProvider(Map<String, Object> provider) { this.provider = provider; }

    public Map<String, Object> getPricing() { return pricing; }
    public void setPricing(Map<String, Object> pricing) { this.pricing = pricing; }

    public List<Map<String, Object>> getTimeline() { return timeline; }
    public void setTimeline(List<Map<String, Object>> timeline) { this.timeline = timeline; }
}
