package com.homecare.controller;

import com.homecare.service.PaymentService;
import com.homecare.service.StripeService;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Event;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;

/**
 * Endpoint public sécurisé par signature cryptographique Stripe pour la réception des Webhooks.
 */
@RestController
@RequestMapping("/api/stripe")
public class StripeWebhookController {

    private static final Logger log = LoggerFactory.getLogger(StripeWebhookController.class);

    private final StripeService stripeService;
    private final PaymentService paymentService;

    public StripeWebhookController(StripeService stripeService, PaymentService paymentService) {
        this.stripeService = stripeService;
        this.paymentService = paymentService;
    }

    @PostMapping("/webhook")
    public ResponseEntity<?> handleStripeWebhook(
            @RequestBody String payload,
            @RequestHeader(value = "Stripe-Signature", required = false) String sigHeader) {

        if (sigHeader == null || sigHeader.isBlank()) {
            log.warn("Webhook reçu sans en-tête Stripe-Signature");
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "En-tête Stripe-Signature manquant"));
        }

        try {
            Event event = stripeService.constructWebhookEvent(payload, sigHeader);
            paymentService.handleWebhookEvent(event);
            return ResponseEntity.ok(Collections.singletonMap("received", true));
        } catch (SignatureVerificationException e) {
            log.error("Échec de vérification de la signature du Webhook Stripe : {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Signature Stripe invalide"));
        } catch (Exception e) {
            log.error("Erreur interne lors du traitement du Webhook Stripe : {}", e.getMessage(), e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Collections.singletonMap("error", "Erreur lors du traitement : " + e.getMessage()));
        }
    }
}
