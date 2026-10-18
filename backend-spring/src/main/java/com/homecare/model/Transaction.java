package com.homecare.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Modèle de transaction financière associée à un paiement (PAIEMENT, VERSEMENT, COMMISSION, REMBOURSEMENT).
 */
public class Transaction {
    private UUID id;
    private UUID paymentId;
    private UUID bookingId;
    private String type; // PAIEMENT, VERSEMENT, COMMISSION, REMBOURSEMENT
    private BigDecimal amount;
    private String description;
    private OffsetDateTime createdAt;

    public Transaction() {}

    public Transaction(UUID paymentId, UUID bookingId, String type, BigDecimal amount, String description) {
        this.id = UUID.randomUUID();
        this.paymentId = paymentId;
        this.bookingId = bookingId;
        this.type = type;
        this.amount = amount;
        this.description = description;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getPaymentId() { return paymentId; }
    public void setPaymentId(UUID paymentId) { this.paymentId = paymentId; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
