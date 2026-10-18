package com.homecare.model;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

/**
 * Modèle de paiement escrow Stripe.
 * Statuts possibles : pending (EN_ATTENTE), held (SEQUESTRE), released (LIBERE), refunded (REMBOURSE), failed (ECHOUE).
 */
public class Payment {
    private UUID id;
    private UUID bookingId;
    private String stripePaymentIntentId;
    private BigDecimal amount;
    private BigDecimal commission;
    private BigDecimal providerAmount;
    private String status;
    private String method;
    private String carteMarque;
    private String last4;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public Payment() {}

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }

    public UUID getBookingId() { return bookingId; }
    public void setBookingId(UUID bookingId) { this.bookingId = bookingId; }

    public String getStripePaymentIntentId() { return stripePaymentIntentId; }
    public void setStripePaymentIntentId(String stripePaymentIntentId) { this.stripePaymentIntentId = stripePaymentIntentId; }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public BigDecimal getCommission() { return commission; }
    public void setCommission(BigDecimal commission) { this.commission = commission; }

    public BigDecimal getProviderAmount() { return providerAmount; }
    public void setProviderAmount(BigDecimal providerAmount) { this.providerAmount = providerAmount; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getMethod() { return method; }
    public void setMethod(String method) { this.method = method; }

    public String getCarteMarque() { return carteMarque; }
    public void setCarteMarque(String carteMarque) { this.carteMarque = carteMarque; }

    public String getLast4() { return last4; }
    public void setLast4(String last4) { this.last4 = last4; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }

    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
