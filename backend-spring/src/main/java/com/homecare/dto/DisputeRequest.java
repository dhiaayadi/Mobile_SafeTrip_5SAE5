package com.homecare.dto;

import java.math.BigDecimal;
import java.util.UUID;

public class DisputeRequest {
    private UUID bookingId;
    private String bookingRef;
    private String serviceTitle;
    private UUID accusedId;
    private String accusedName;
    private String accusedRole;
    private String reason;
    private String description;
    private String category;
    private BigDecimal amount;
    private BigDecimal disputedAmount;

    public DisputeRequest() {}

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public String getBookingRef() { return bookingRef; }
    public void setBookingRef(String bookingRef) { this.bookingRef = bookingRef; }

    public String getServiceTitle() { return serviceTitle; }
    public void setServiceTitle(String serviceTitle) { this.serviceTitle = serviceTitle; }

    public UUID getAccusedId() { return accusedId; }
    public void setAccusedId(UUID accusedId) { this.accusedId = accusedId; }

    public String getAccusedName() { return accusedName; }
    public void setAccusedName(String accusedName) { this.accusedName = accusedName; }

    public String getAccusedRole() { return accusedRole; }
    public void setAccusedRole(String accusedRole) { this.accusedRole = accusedRole; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public BigDecimal getDisputedAmount() { return disputedAmount; }
    public void setDisputedAmount(BigDecimal disputedAmount) { this.disputedAmount = disputedAmount; }
}
