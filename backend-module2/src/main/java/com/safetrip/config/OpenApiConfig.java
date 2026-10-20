package com.safetrip.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI customOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("SafeTrip API - Backend Spring Boot")
                        .version("1.0.0")
                        .description("API REST complète pour la plateforme SafeTrip : recherche de lieux sûrs, urgences, pharmacies 24/7, gestion des avis et retours de sécurité voyageurs.")
                        .contact(new Contact()
                                .name("Équipe SafeTrip")
                                .email("contact@safetrip.app"))
                        .license(new License()
                                .name("Apache 2.0")
                                .url("https://spring.io")));
    }
}
