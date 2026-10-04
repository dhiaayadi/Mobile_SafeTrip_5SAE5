package com.safetrip.module4.service;

import com.safetrip.module4.entity.Memory;
import com.safetrip.module4.repository.MemoryRepository;
import com.safetrip.module4.repository.TravelJournalRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class MemoryService {

    private final MemoryRepository memoryRepository;
    private final TravelJournalRepository journalRepository;

    public MemoryService(MemoryRepository memoryRepository,
                         TravelJournalRepository journalRepository) {
        this.memoryRepository = memoryRepository;
        this.journalRepository = journalRepository;
    }

    public List<Memory> getMemoriesByJournal(String journalId, String userId) {
        // Verify journal belongs to user
        journalRepository.findByIdAndUserId(journalId, userId)
                .orElseThrow(() -> new RuntimeException("Carnet de voyage non trouvé"));
        return memoryRepository.findByJournalIdOrderByDateDesc(journalId);
    }

    public Memory getMemory(String id, String userId) {
        return memoryRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new RuntimeException("Souvenir non trouvé"));
    }

    public Memory createMemory(String userId, String journalId, Memory memory) {
        // Verify journal belongs to user
        journalRepository.findByIdAndUserId(journalId, userId)
                .orElseThrow(() -> new RuntimeException("Carnet de voyage non trouvé"));

        memory.setId(UUID.randomUUID().toString());
        memory.setUserId(userId);
        memory.setJournalId(journalId);
        return memoryRepository.save(memory);
    }

    public Memory updateMemory(String id, String userId, Memory updated) {
        Memory existing = getMemory(id, userId);

        if (updated.getTitle() != null) existing.setTitle(updated.getTitle());
        if (updated.getDescription() != null) existing.setDescription(updated.getDescription());
        if (updated.getPhotoUrl() != null) existing.setPhotoUrl(updated.getPhotoUrl());
        if (updated.getLocation() != null) existing.setLocation(updated.getLocation());
        if (updated.getLatitude() != null) existing.setLatitude(updated.getLatitude());
        if (updated.getLongitude() != null) existing.setLongitude(updated.getLongitude());
        if (updated.getMood() != null) existing.setMood(updated.getMood());
        if (updated.getDate() != null) existing.setDate(updated.getDate());

        return memoryRepository.save(existing);
    }

    public void deleteMemory(String id, String userId) {
        Memory memory = getMemory(id, userId);
        memoryRepository.delete(memory);
    }
}
