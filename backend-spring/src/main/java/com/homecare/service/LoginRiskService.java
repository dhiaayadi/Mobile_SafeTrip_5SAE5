package com.homecare.service;

import com.homecare.repository.LoginHistoryRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.time.LocalTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class LoginRiskService {

    private static final ZoneId TUNIS = ZoneId.of("Africa/Tunis");

    private final LoginHistoryRepository history;
    private final RestTemplate rest;

    @Value("${homecare.ai.url:http://localhost:8001}")
    private String aiUrl;

    @Value("${homecare.risk.demo-mode:false}")
    private boolean demoMode;

    public LoginRiskService(LoginHistoryRepository history) {
        this.history = history;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);   // 2 s
        factory.setReadTimeout(3000);      // 3 s
        this.rest = new RestTemplate(factory);
    }

    /**
     * Construit les 5 variables du modèle.
     * À appeler AVANT d'enregistrer la tentative en cours.
     */
    public Map<String, Object> buildFeatures(String email, String ip, String userAgent, Integer demoHour) {
        int hour = (demoMode && demoHour != null && demoHour >= 0 && demoHour <= 23)
                ? demoHour
                : LocalTime.now(TUNIS).getHour();

        int failed = history.countRecentFailures(email, 15);

        // Première connexion : rien à comparer, donc pas "nouvelle IP/appareil"
        boolean firstTime = history.countSuccesses(email) == 0;
        boolean newIp     = !firstTime && !history.hasSuccessWithIp(email, ip);
        boolean newDevice = !firstTime && !history.hasSuccessWithAgent(email, userAgent);

        Double gap = history.hoursSinceLastSuccess(email);
        double hoursSince = gap == null ? 24.0 : Math.min(gap, 720.0);

        Map<String, Object> f = new HashMap<>();
        f.put("hour", hour);
        f.put("failedAttempts", failed);
        f.put("newIp", newIp);
        f.put("newDevice", newDevice);
        f.put("hoursSinceLastLogin", hoursSince);
        return f;
    }

    /** Appelle le service Flask. En cas de panne : mode dégradé (on n'empêche pas la connexion). */
    @SuppressWarnings("unchecked")
    public Map<String, Object> evaluate(Map<String, Object> features) {
        try {
            Map<String, Object> res = rest.postForObject(aiUrl + "/api/ai/login-risk", features, Map.class);
            if (res != null && res.get("riskScore") != null) {
                return res;
            }
        } catch (Exception e) {
            System.err.println("[LOGIN-RISK] Service IA indisponible : " + e.getMessage());
        }
        Map<String, Object> fallback = new HashMap<>();
        fallback.put("riskScore", 0);
        fallback.put("level", "unknown");
        fallback.put("reasons", List.of("Analyse IA indisponible"));
        return fallback;
    }
}
