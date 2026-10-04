package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Favorite;
import com.safetrip.module4.service.FavoriteService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/favorites")
public class FavoriteController {

    private final FavoriteService favoriteService;

    public FavoriteController(FavoriteService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getFavorites(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<Favorite> favorites = favoriteService.getFavorites(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "favorites", favorites,
                "count", favorites.size()
        ));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> addFavorite(
            Authentication auth,
            @RequestBody Map<String, String> body) {
        String userId = auth.getPrincipal().toString();
        Favorite favorite = favoriteService.addFavorite(
                userId,
                body.get("activityId"),
                body.getOrDefault("notes", null)
        );
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Ajouté aux favoris",
                "favorite", favorite
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> removeFavorite(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        favoriteService.removeFavorite(userId, id);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Retiré des favoris"
        ));
    }

    @GetMapping("/check/{activityId}")
    public ResponseEntity<Map<String, Object>> isFavorite(
            Authentication auth,
            @PathVariable String activityId) {
        String userId = auth.getPrincipal().toString();
        boolean isFav = favoriteService.isFavorite(userId, activityId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "isFavorite", isFav
        ));
    }
}
