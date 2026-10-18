package com.homecare;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class HomeCareApplication {

    public static void main(String[] args) {
        SpringApplication.run(HomeCareApplication.class, args);
        System.out.println("\n=========================================");
        System.out.println("  HomeCare Spring Boot API started on 5000");
        System.out.println("  Connected to PostgreSQL homecare_db");
        System.out.println("=========================================\n");
    }
}
