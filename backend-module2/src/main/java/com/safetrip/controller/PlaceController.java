package com.safetrip.controller;

import com.safetrip.model.Place;
import com.safetrip.service.PlaceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/places")
@CrossOrigin(origins = "*", allowedHeaders = "*")
@Tag(name = "Lieux & Points d'Intérêt", description = "Gestion et recherche des lieux sûrs, hôtels, restaurants, urgences, pharmacies")
public class PlaceController {

    private final PlaceService placeService;

    @Autowired
    public PlaceController(PlaceService placeService) {
        this.placeService = placeService;
    }

    @GetMapping
    @Operation(summary = "Rechercher et filtrer des lieux", description = "Filtre par type, mot-clé, position géographique GPS et rayon")
    public ResponseEntity<List<Place>> searchPlaces(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radius) {
        List<Place> results = placeService.searchPlaces(type, query, lat, lng, radius);
        return ResponseEntity.ok(results);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Obtenir les détails d'un lieu par son ID")
    public ResponseEntity<Place> getPlaceById(
            @PathVariable Long id,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {
        Place place = placeService.getPlaceById(id, lat, lng);
        return ResponseEntity.ok(place);
    }

    @GetMapping("/types")
    @Operation(summary = "Liste des types et catégories de lieux disponibles")
    public ResponseEntity<List<String>> getAvailableTypes() {
        return ResponseEntity.ok(placeService.getAvailableTypes());
    }

    @PostMapping
    @Operation(summary = "Ajouter un nouveau lieu")
    public ResponseEntity<Place> createPlace(@RequestBody Place place) {
        Place created = placeService.createPlace(place);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Mettre à jour un lieu existant")
    public ResponseEntity<Place> updatePlace(@PathVariable Long id, @RequestBody Place place) {
        Place updated = placeService.updatePlace(id, place);
        return ResponseEntity.ok(updated);
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer un lieu")
    public ResponseEntity<Void> deletePlace(@PathVariable Long id) {
        placeService.deletePlace(id);
        return ResponseEntity.noContent().build();
    }
}
