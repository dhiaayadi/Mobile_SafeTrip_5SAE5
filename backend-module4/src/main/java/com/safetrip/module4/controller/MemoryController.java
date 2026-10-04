package com.safetrip.module4.controller;

import com.safetrip.module4.entity.Memory;
import com.safetrip.module4.service.MemoryService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/memories")
public class MemoryController {

    private final MemoryService memoryService;

    public MemoryController(MemoryService memoryService) {
        this.memoryService = memoryService;
    }

    @GetMapping("/journal/{journalId}")
    public ResponseEntity<Map<String, Object>> getMemoriesByJournal(
            Authentication auth,
            @PathVariable String journalId) {
        String userId = auth.getPrincipal().toString();
        List<Memory> memories = memoryService.getMemoriesByJournal(journalId, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "memories", memories,
                "count", memories.size()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getMemory(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        Memory memory = memoryService.getMemory(id, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "memory", memory
        ));
    }

    @PostMapping("/journal/{journalId}")
    public ResponseEntity<Map<String, Object>> createMemory(
            Authentication auth,
            @PathVariable String journalId,
            @RequestBody Memory memory) {
        String userId = auth.getPrincipal().toString();
        Memory created = memoryService.createMemory(userId, journalId, memory);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Souvenir créé",
                "memory", created
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateMemory(
            Authentication auth,
            @PathVariable String id,
            @RequestBody Memory memory) {
        String userId = auth.getPrincipal().toString();
        Memory updated = memoryService.updateMemory(id, userId, memory);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Souvenir mis à jour",
                "memory", updated
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteMemory(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        memoryService.deleteMemory(id, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Souvenir supprimé"
        ));
    }
}
