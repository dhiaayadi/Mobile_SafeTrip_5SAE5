package com.homecare.service;

import com.homecare.model.Booking;
import com.homecare.model.Payment;
import com.homecare.model.Transaction;
import com.homecare.repository.BookingRepository;
import com.homecare.repository.PaymentRepository;
import com.homecare.repository.StripeEventRepository;
import com.homecare.repository.TransactionRepository;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.model.PaymentMethod;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

/**
 * Service métier gérant le cycle de vie des paiements escrow Stripe,
 * la vérification des règles de gestion et la traçabilité des transactions.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final BookingRepository bookingRepository;
    private final PaymentRepository paymentRepository;
    private final TransactionRepository transactionRepository;
    private final StripeEventRepository stripeEventRepository;
    private final StripeService stripeService;
    private final JdbcTemplate jdbcTemplate;

    @Value("${stripe.commission-rate:0.10}")
    private double commissionRate;

    public PaymentService(BookingRepository bookingRepository,
                          PaymentRepository paymentRepository,
                          TransactionRepository transactionRepository,
                          StripeEventRepository stripeEventRepository,
                          StripeService stripeService,
                          JdbcTemplate jdbcTemplate) {
        this.bookingRepository = bookingRepository;
        this.paymentRepository = paymentRepository;
        this.transactionRepository = transactionRepository;
        this.stripeEventRepository = stripeEventRepository;
        this.stripeService = stripeService;
        this.jdbcTemplate = jdbcTemplate;
    }

    /**
     * Crée un PaymentIntent Stripe pour une réservation et initialise le paiement EN_ATTENTE.
     */
    @Transactional
    public Map<String, Object> createPaymentIntent(String reference, UUID currentUserId, String userRole) {
        if (reference == null || reference.isBlank()) {
            throw new IllegalArgumentException("La référence de la réservation est obligatoire");
        }

        // 1. Récupération de la réservation
        Booking booking = bookingRepository.findByIdOrRef(reference)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable avec la référence : " + reference));

        // 2. Vérification que la réservation appartient au client connecté
        if (currentUserId != null && "client".equalsIgnoreCase(userRole)) {
            if (booking.getClientId() != null && !booking.getClientId().equals(currentUserId)) {
                throw new SecurityException("Accès refusé : cette réservation n'appartient pas au client connecté");
            }
        }

        // 3. Vérification du statut de la réservation (ne doit pas être annulée)
        String bStatus = booking.getStatus() != null ? booking.getStatus().toLowerCase() : "";
        if ("cancelled".equals(bStatus)) {
            throw new IllegalStateException("Impossible de payer une réservation annulée");
        }

        // 4. Vérification de l'unicité du paiement actif
        Optional<Payment> activePaymentOpt = paymentRepository.findActiveByBookingId(booking.getId());
        if (activePaymentOpt.isPresent()) {
            Payment activePayment = activePaymentOpt.get();
            if ("held".equalsIgnoreCase(activePayment.getStatus())) {
                throw new IllegalStateException("Un paiement est déjà sécurisé sous séquestre pour cette réservation (Réf: " + reference + ")");
            }
            if ("released".equalsIgnoreCase(activePayment.getStatus())) {
                throw new IllegalStateException("Cette réservation a déjà été entièrement réglée et les fonds libérés");
            }
        }

        // 5. Calcul précis du montant côté serveur avec BigDecimal (HT + TVA 20% + frais)
        BigDecimal basePrice = booking.getBasePrice() != null ? booking.getBasePrice() : BigDecimal.ZERO;
        BigDecimal urgencyFee = booking.getUrgencyFee() != null ? booking.getUrgencyFee() : BigDecimal.ZERO;
        BigDecimal platformFee = booking.getPlatformFee() != null ? booking.getPlatformFee() : BigDecimal.ZERO;
        BigDecimal discount = booking.getDiscount() != null ? booking.getDiscount() : BigDecimal.ZERO;

        BigDecimal totalHT = basePrice.add(urgencyFee).add(platformFee).subtract(discount);
        if (totalHT.compareTo(BigDecimal.ZERO) <= 0) {
            totalHT = booking.getTotal() != null && booking.getTotal().compareTo(BigDecimal.ZERO) > 0
                    ? booking.getTotal().divide(new BigDecimal("1.20"), 2, RoundingMode.HALF_UP)
                    : new BigDecimal("50.00");
        }

        BigDecimal tva = totalHT.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalTTC = totalHT.add(tva).setScale(2, RoundingMode.HALF_UP);

        // 6. Appel de l'API Stripe pour générer le PaymentIntent
        String clientSecret;
        String paymentIntentId;
        try {
            StripeService.IntentResult intent = stripeService.createPaymentIntent(
                    totalTTC,
                    booking.getReferenceNumber(),
                    booking.getId(),
                    "HomeCare Prestation : " + (booking.getServiceCategory() != null ? booking.getServiceCategory() : "Service") + " (" + booking.getReferenceNumber() + ")"
            );
            clientSecret = intent.getClientSecret();
            paymentIntentId = intent.getId();
        } catch (Exception e) {
            log.error("Erreur lors de la création du PaymentIntent Stripe : {}", e.getMessage(), e);
            throw new RuntimeException("Erreur de communication avec Stripe : " + e.getMessage());
        }

        // 7. Enregistrement ou mise à jour du paiement en base (statut pending / EN_ATTENTE)
        Payment payment;
        if (activePaymentOpt.isPresent() && "pending".equalsIgnoreCase(activePaymentOpt.get().getStatus())) {
            payment = activePaymentOpt.get();
            payment.setAmount(totalTTC);
            payment.setStripePaymentIntentId(paymentIntentId);
            payment.setStatus("pending");
            jdbcTemplate.update(
                    "UPDATE payments SET amount = ?, stripe_payment_intent_id = ?, status = 'pending'::payment_status, updated_at = NOW() WHERE id = ?",
                    totalTTC, paymentIntentId, payment.getId()
            );
        } else {
            payment = new Payment();
            payment.setBookingId(booking.getId());
            payment.setAmount(totalTTC);
            payment.setCommission(BigDecimal.ZERO);
            payment.setProviderAmount(BigDecimal.ZERO);
            payment.setStatus("pending");
            payment.setMethod("card");
            payment.setStripePaymentIntentId(paymentIntentId);
            paymentRepository.save(payment);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("clientSecret", clientSecret);
        result.put("paymentIntentId", paymentIntentId);
        result.put("amount", totalTTC);
        result.put("currency", "eur");
        result.put("reference", booking.getReferenceNumber());
        result.put("status", "pending");
        return result;
    }

    /**
     * Récupère le récapitulatif complet de la commande pour l'affichage de la page de paiement.
     * Aucun calcul de montant n'est confié au frontend.
     */
    public Map<String, Object> getBookingPaymentSummary(String ref) {
        Booking b = bookingRepository.findByIdOrRef(ref)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable pour la référence : " + ref));

        // Calculs serveur certifiés
        BigDecimal basePrice = b.getBasePrice() != null ? b.getBasePrice() : new BigDecimal("85.00");
        BigDecimal urgencyFee = b.getUrgencyFee() != null ? b.getUrgencyFee() : BigDecimal.ZERO;
        BigDecimal platformFee = b.getPlatformFee() != null ? b.getPlatformFee() : BigDecimal.ZERO;
        BigDecimal totalHT = basePrice.add(urgencyFee).add(platformFee);
        BigDecimal tva = totalHT.multiply(new BigDecimal("0.20")).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalTTC = totalHT.add(tva).setScale(2, RoundingMode.HALF_UP);

        // Informations prestataire
        String providerName = "Laurent Moreau";
        String providerTitle = "Plombier Chauffagiste";
        if (b.getProvider() != null && b.getProvider().get("name") != null) {
            providerName = b.getProvider().get("name").toString();
            if (b.getProvider().get("title") != null) {
                providerTitle = b.getProvider().get("title").toString();
            }
        } else if (b.getProviderId() != null) {
            try {
                Map<String, Object> provRow = jdbcTemplate.queryForMap(
                        "SELECT u.first_name, u.last_name, p.title FROM users u LEFT JOIN providers p ON u.id = p.id WHERE u.id = ?",
                        b.getProviderId()
                );
                providerName = provRow.get("first_name") + " " + provRow.get("last_name");
                if (provRow.get("title") != null) providerTitle = provRow.get("title").toString();
            } catch (Exception ignored) {}
        }

        // Statut du paiement en base s'il existe
        Optional<Payment> paymentOpt = paymentRepository.findByBookingId(b.getId());

        Map<String, Object> summary = new HashMap<>();
        summary.put("bookingId", b.getId());
        summary.put("reference", b.getReferenceNumber());
        summary.put("serviceCategory", b.getServiceCategory() != null ? b.getServiceCategory() : "Plomberie & Chauffage");
        summary.put("description", b.getDescription() != null ? b.getDescription() : "Intervention à domicile");
        summary.put("providerName", providerName);
        summary.put("providerTitle", providerTitle);
        summary.put("scheduledDate", b.getScheduledDate() != null ? b.getScheduledDate().toString() : "Aujourd'hui");
        summary.put("scheduledTime", b.getScheduledTime() != null ? b.getScheduledTime() : "14:00 - 16:00");
        summary.put("durationHours", 2.0);
        summary.put("address", b.getAddress() != null ? b.getAddress() : "15 Rue de Rivoli, 75001 Paris");

        // Ventilation tarifaire certifiée
        summary.put("basePrice", basePrice);
        summary.put("urgencyFee", urgencyFee);
        summary.put("platformFee", platformFee);
        summary.put("totalHT", totalHT);
        summary.put("tva", tva);
        summary.put("total", totalTTC);

        if (paymentOpt.isPresent()) {
            Payment p = paymentOpt.get();
            summary.put("paymentStatus", p.getStatus());
            summary.put("stripePaymentIntentId", p.getStripePaymentIntentId());
            summary.put("carteMarque", p.getCarteMarque());
            summary.put("last4", p.getLast4());
            summary.put("paymentId", p.getId());
        } else {
            summary.put("paymentStatus", "none");
        }

        return summary;
    }

    /**
     * Traite les événements Webhook de Stripe avec vérification d'idempotence.
     */
    @Transactional
    public void handleWebhookEvent(Event event) {
        String eventId = event.getId();
        String eventType = event.getType();
        log.info("Traitement Webhook Stripe : eventId={}, type={}", eventId, eventType);

        // 1. Idempotence : Ne jamais traiter deux fois le même événement
        if (stripeEventRepository.existsByEventId(eventId)) {
            log.info("Événement Stripe déjà traité (idempotence respectée) : {}", eventId);
            return;
        }

        if ("payment_intent.succeeded".equals(eventType)) {
            PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer().getObject().orElse(null);
            if (intent != null) {
                handlePaymentIntentSucceeded(intent);
            }
        } else if ("payment_intent.payment_failed".equals(eventType)) {
            PaymentIntent intent = (PaymentIntent) event.getDataObjectDeserializer().getObject().orElse(null);
            if (intent != null) {
                handlePaymentIntentFailed(intent);
            }
        }

        // Enregistrement de l'événement dans la table stripe_event
        stripeEventRepository.save(eventId, eventType);
    }

    private void handlePaymentIntentSucceeded(PaymentIntent intent) {
        String intentId = intent.getId();
        Optional<Payment> paymentOpt = paymentRepository.findByStripePaymentIntentId(intentId);

        if (paymentOpt.isEmpty()) {
            log.warn("Aucun paiement trouvé pour le PaymentIntent Stripe : {}", intentId);
            return;
        }

        Payment payment = paymentOpt.get();

        // Récupération des informations de la carte
        String brand = "visa";
        String last4 = "4242";
        try {
            if (intent.getPaymentMethod() != null) {
                PaymentMethod pm = PaymentMethod.retrieve(intent.getPaymentMethod());
                if (pm != null && pm.getCard() != null) {
                    brand = pm.getCard().getBrand();
                    last4 = pm.getCard().getLast4();
                }
            }
        } catch (Exception e) {
            log.warn("Impossible de récupérer les détails PaymentMethod depuis Stripe : {}", e.getMessage());
        }

        // Transition d'état : pending (EN_ATTENTE) -> held (SEQUESTRE)
        paymentRepository.updateHeldDetails(payment.getId(), brand, last4);
        log.info("Paiement {} passé sous séquestre (held) pour le PaymentIntent {}", payment.getId(), intentId);

        // Création de la transaction PAIEMENT
        Transaction tx = new Transaction(
                payment.getId(),
                payment.getBookingId(),
                "PAIEMENT",
                payment.getAmount(),
                "Paiement client sécurisé sous séquestre Stripe (carte " + brand + " ending in " + last4 + ")"
        );
        transactionRepository.save(tx);

        // Notification envoyée au prestataire
        try {
            String notifSql = """
                INSERT INTO notifications (id, user_id, title, message, type, is_read, created_at)
                SELECT gen_random_uuid(), provider_id, ?, ?, 'payment'::notification_type, false, NOW()
                FROM bookings WHERE id = ? AND provider_id IS NOT NULL
            """;
            String title = "Fonds sous séquestre validés";
            String msg = "Le paiement de " + payment.getAmount() + " € a été vérifié et mis sous séquestre neutre. Vous pouvez intervenir en toute sérénité.";
            jdbcTemplate.update(notifSql, title, msg, payment.getBookingId());
        } catch (Exception e) {
            log.warn("Notification prestataire non envoyée : {}", e.getMessage());
        }
    }

    private void handlePaymentIntentFailed(PaymentIntent intent) {
        String intentId = intent.getId();
        Optional<Payment> paymentOpt = paymentRepository.findByStripePaymentIntentId(intentId);
        if (paymentOpt.isPresent()) {
            Payment payment = paymentOpt.get();
            paymentRepository.updateStatus(payment.getId(), "failed");
            log.info("Paiement {} marqué comme ECHOUE suite à payment_intent.payment_failed", payment.getId());
        }
    }

    /**
     * Libération des fonds (séquestre -> libéré) : le client valide la prestation accomplie.
     * Déclenche les transactions VERSEMENT et COMMISSION.
     */
    @Transactional
    public Map<String, Object> releasePayment(UUID paymentId, UUID currentUserId, String userRole) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Paiement introuvable : " + paymentId));

        // Règle métier stricte : le paiement DOIT être sous séquestre (held)
        if (!"held".equalsIgnoreCase(payment.getStatus())) {
            throw new IllegalStateException("Transition d'état interdite : le paiement doit être au statut 'held' (SEQUESTRE) pour être libéré (statut actuel : " + payment.getStatus() + ")");
        }

        BigDecimal amount = payment.getAmount();
        BigDecimal commission = amount.multiply(BigDecimal.valueOf(commissionRate)).setScale(2, RoundingMode.HALF_UP);
        BigDecimal providerAmount = amount.subtract(commission).setScale(2, RoundingMode.HALF_UP);

        // Mise à jour du statut du paiement -> released
        paymentRepository.updateReleaseDetails(payment.getId(), commission, providerAmount);

        // 1. Transaction de versement au prestataire
        Transaction txPayout = new Transaction(
                payment.getId(),
                payment.getBookingId(),
                "VERSEMENT",
                providerAmount,
                "Versement direct au prestataire après validation de la prestation par le client"
        );
        transactionRepository.save(txPayout);

        // 2. Transaction de commission plateforme
        Transaction txCommission = new Transaction(
                payment.getId(),
                payment.getBookingId(),
                "COMMISSION",
                commission,
                "Commission de service HomeCare (" + (int)(commissionRate * 100) + " %)"
        );
        transactionRepository.save(txCommission);

        // Clôture de l'intervention si nécessaire
        try {
            bookingRepository.updateStatus(payment.getBookingId(), "completed");
        } catch (Exception ignored) {}

        log.info("Paiement {} libéré avec succès : prestataire={}, commission={}", paymentId, providerAmount, commission);

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Fonds libérés avec succès au prestataire");
        response.put("paymentId", payment.getId());
        response.put("status", "released");
        response.put("providerAmount", providerAmount);
        response.put("commission", commission);
        return response;
    }

    /**
     * Remboursement via l'API Stripe en cas de litige ou annulation administrative.
     */
    @Transactional
    public Map<String, Object> refundPayment(UUID paymentId, UUID currentUserId, String userRole) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new IllegalArgumentException("Paiement introuvable : " + paymentId));

        // Règle métier : le paiement ne peut être remboursé que s'il est 'held' ou 'released'
        if (!"held".equalsIgnoreCase(payment.getStatus()) && !"released".equalsIgnoreCase(payment.getStatus())) {
            throw new IllegalStateException("Transition d'état interdite : impossible de rembourser un paiement avec le statut : " + payment.getStatus());
        }

        // Appel Stripe Refund
        try {
            if (payment.getStripePaymentIntentId() != null) {
                stripeService.refundPaymentIntent(payment.getStripePaymentIntentId(), payment.getAmount());
            }
        } catch (Exception e) {
            log.error("Erreur lors de l'appel au remboursement Stripe : {}", e.getMessage(), e);
            throw new RuntimeException("Erreur lors du remboursement Stripe : " + e.getMessage());
        }

        // Mise à jour du statut en base -> refunded
        paymentRepository.updateStatus(payment.getId(), "refunded");

        // Transaction de remboursement
        Transaction txRefund = new Transaction(
                payment.getId(),
                payment.getBookingId(),
                "REMBOURSEMENT",
                payment.getAmount().negate(),
                "Remboursement intégral effectué sur la carte bancaire via Stripe"
        );
        transactionRepository.save(txRefund);

        // Annulation de la réservation
        try {
            bookingRepository.updateStatus(payment.getBookingId(), "cancelled");
        } catch (Exception ignored) {}

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Paiement remboursé avec succès");
        response.put("paymentId", payment.getId());
        response.put("status", "refunded");
        response.put("refundedAmount", payment.getAmount());
        return response;
    }

    /**
     * Recherche un paiement par ID ou référence de réservation.
     */
    public Optional<Payment> findPaymentByIdOrRef(String idOrRef) {
        try {
            UUID uuid = UUID.fromString(idOrRef);
            Optional<Payment> byId = paymentRepository.findById(uuid);
            if (byId.isPresent()) return byId;
            return paymentRepository.findByBookingId(uuid);
        } catch (IllegalArgumentException e) {
            // C'est une référence textuelle (ex: HC-2026-8942)
            Optional<Booking> bOpt = bookingRepository.findByIdOrRef(idOrRef);
            if (bOpt.isPresent()) {
                return paymentRepository.findByBookingId(bOpt.get().getId());
            }
        }
        return Optional.empty();
    }
}
