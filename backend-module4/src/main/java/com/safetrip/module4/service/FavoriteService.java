package com.safetrip.module4.service;

import com.safetrip.module4.entity.Favorite;
import com.safetrip.module4.repository.FavoriteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class FavoriteService {

    private final FavoriteRepository repository;

    public FavoriteService(FavoriteRepository repository) {
        this.repository = repository;
    }

    public List<Favorite> getFavorites(String userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public Favorite addFavorite(String userId, String activityId, String notes) {
        // Check if already exists
        if (repository.existsByUserIdAndActivityId(userId, activityId)) {
            throw new RuntimeException("Cette activité est déjà dans vos favoris");
        }

        Favorite favorite = Favorite.builder()
                .id(UUID.randomUUID().toString())
                .userId(userId)
                .activityId(activityId)
                .notes(notes)
                .build();

        return repository.save(favorite);
    }

    @Transactional
    public void removeFavorite(String userId, String favoriteId) {
        Favorite favorite = repository.findById(favoriteId)
                .orElseThrow(() -> new RuntimeException("Favori non trouvé"));

        if (!favorite.getUserId().equals(userId)) {
            throw new RuntimeException("Non autorisé");
        }

        repository.delete(favorite);
    }

    public boolean isFavorite(String userId, String activityId) {
        return repository.existsByUserIdAndActivityId(userId, activityId);
    }
}
