package com.safetrip.module4.service;

import com.safetrip.module4.entity.TravelJournal;
import com.safetrip.module4.repository.TravelJournalRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class TravelJournalService {

    private final TravelJournalRepository repository;

    public TravelJournalService(TravelJournalRepository repository) {
        this.repository = repository;
    }

    public List<TravelJournal> getJournals(String userId) {
        return repository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public TravelJournal getJournal(String id, String userId) {
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Carnet de voyage non trouvé"));
    }

    public TravelJournal createJournal(String userId, TravelJournal journal) {
        journal.setId(UUID.randomUUID().toString());
        journal.setUserId(userId);
        return repository.save(journal);
    }

    public TravelJournal updateJournal(String id, String userId, TravelJournal updated) {
        TravelJournal existing = getJournal(id, userId);
        
        if (updated.getTitle() != null) existing.setTitle(updated.getTitle());
        if (updated.getDestination() != null) existing.setDestination(updated.getDestination());
        if (updated.getStartDate() != null) existing.setStartDate(updated.getStartDate());
        if (updated.getEndDate() != null) existing.setEndDate(updated.getEndDate());
        if (updated.getStatus() != null) existing.setStatus(updated.getStatus());
        if (updated.getNotes() != null) existing.setNotes(updated.getNotes());

        return repository.save(existing);
    }

    public void deleteJournal(String id, String userId) {
        TravelJournal journal = getJournal(id, userId);
        repository.delete(journal);
    }
}
