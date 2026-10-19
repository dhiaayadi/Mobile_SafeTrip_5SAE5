package com.safetrip.module4.controller;

import com.safetrip.module4.entity.TravelJournal;
import com.safetrip.module4.service.TravelJournalService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/module4/journals")
public class TravelJournalController {

    private final TravelJournalService journalService;

    public TravelJournalController(TravelJournalService journalService) {
        this.journalService = journalService;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> getJournals(Authentication auth) {
        String userId = auth.getPrincipal().toString();
        List<TravelJournal> journals = journalService.getJournals(userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "journals", journals,
                "count", journals.size()
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> getJournal(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        TravelJournal journal = journalService.getJournal(id, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "journal", journal
        ));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> createJournal(
            Authentication auth,
            @RequestBody TravelJournal journal) {
        String userId = auth.getPrincipal().toString();
        TravelJournal created = journalService.createJournal(userId, journal);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Carnet de voyage créé",
                "journal", created
        ));
    }

    @PutMapping("/{id}")
    public ResponseEntity<Map<String, Object>> updateJournal(
            Authentication auth,
            @PathVariable String id,
            @RequestBody TravelJournal journal) {
        String userId = auth.getPrincipal().toString();
        TravelJournal updated = journalService.updateJournal(id, userId, journal);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Carnet de voyage mis à jour",
                "journal", updated
        ));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteJournal(
            Authentication auth,
            @PathVariable String id) {
        String userId = auth.getPrincipal().toString();
        journalService.deleteJournal(id, userId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Carnet de voyage supprimé"
        ));
    }
}
