package com.homecare.controller;

import com.homecare.model.Payment;
import com.homecare.repository.PaymentRepository;
import com.homecare.repository.TransactionRepository;
import com.homecare.service.PaymentService;
import com.homecare.util.SecurityUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

/**
 * Contrôleur REST pour la gestion des paiements sécurisés Stripe et séquestre (Escrow).
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final TransactionRepository transactionRepository;

    public PaymentController(PaymentService paymentService,
                             PaymentRepository paymentRepository,
                             TransactionRepository transactionRepository) {
        this.paymentService = paymentService;
        this.paymentRepository = paymentRepository;
        this.transactionRepository = transactionRepository;
    }

    /**
     * POST /api/payments/intent
     * Initialise le PaymentIntent Stripe côté serveur et enregistre le paiement EN_ATTENTE.
     */
    @PostMapping("/intent")
    public ResponseEntity<?> createPaymentIntent(@RequestBody Map<String, String> body) {
        String reference = body.get("reference");
        if (reference == null || reference.isBlank()) {
            reference = body.get("bookingRef");
        }
        if (reference == null || reference.isBlank()) {
            reference = body.get("bookingId");
        }

        UUID userId = SecurityUtils.getCurrentUserId();
        String role = SecurityUtils.getCurrentUserRole();

        try {
            Map<String, Object> result = paymentService.createPaymentIntent(reference, userId, role);
            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la préparation du paiement Stripe : " + e.getMessage()));
        }
    }

    /**
     * GET /api/payments/booking/{ref}
     * Récupère le récapitulatif certifié de la commande et le statut du paiement.
     * Aucun calcul de montant n'est confié au frontend.
     */
    @GetMapping("/booking/{ref}")
    public ResponseEntity<?> getBookingPaymentSummary(@PathVariable String ref) {
        try {
            Map<String, Object> summary = paymentService.getBookingPaymentSummary(ref);
            return ResponseEntity.ok(summary);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la récupération du récapitulatif : " + e.getMessage()));
        }
    }

    /**
     * POST /api/payments/{id}/release
     * Libération des fonds (séquestre -> libéré) par le client ou l'admin.
     */
    @PostMapping("/{id}/release")
    public ResponseEntity<?> releasePayment(@PathVariable String id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        String role = SecurityUtils.getCurrentUserRole();

        try {
            Optional<Payment> pOpt = paymentService.findPaymentByIdOrRef(id);
            if (pOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Collections.singletonMap("error", "Paiement introuvable pour : " + id));
            }

            Map<String, Object> response = paymentService.releasePayment(pOpt.get().getId(), userId, role);
            return ResponseEntity.ok(response);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors de la libération des fonds : " + e.getMessage()));
        }
    }

    /**
     * POST /api/payments/{id}/refund
     * Remboursement via Stripe (Admin ou suite à un litige).
     */
    @PostMapping("/{id}/refund")
    public ResponseEntity<?> refundPayment(@PathVariable String id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        String role = SecurityUtils.getCurrentUserRole();

        // Seul l'administrateur ou un modérateur peut déclencher un remboursement
        if (role != null && !"admin".equalsIgnoreCase(role)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Collections.singletonMap("error", "Action réservée aux administrateurs"));
        }

        try {
            Optional<Payment> pOpt = paymentService.findPaymentByIdOrRef(id);
            if (pOpt.isEmpty()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Collections.singletonMap("error", "Paiement introuvable pour : " + id));
            }

            Map<String, Object> response = paymentService.refundPayment(pOpt.get().getId(), userId, role);
            return ResponseEntity.ok(response);
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Collections.singletonMap("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors du remboursement Stripe : " + e.getMessage()));
        }
    }

    /**
     * GET /api/payments
     * Liste des paiements pour l'administration.
     */
    @GetMapping
    public ResponseEntity<?> getPayments() {
        List<Payment> payments = paymentRepository.findAll(50);
        return ResponseEntity.ok(Collections.singletonMap("payments", payments));
    }

    /**
     * GET /api/payments/transactions
     * Liste des transactions comptables pour la page Transactions de l'Admin.
     */
    @GetMapping("/transactions")
    public ResponseEntity<?> getTransactions(@RequestParam(defaultValue = "50") int limit) {
        List<Map<String, Object>> transactions = transactionRepository.findAllEnriched(limit);
        return ResponseEntity.ok(Collections.singletonMap("transactions", transactions));
    }
}
