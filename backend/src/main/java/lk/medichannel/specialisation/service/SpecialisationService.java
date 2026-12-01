
package lk.medichannel.specialisation.service;

import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.repository.SpecialisationRepository;
import lk.medichannel.exception.ResourceNotFoundException;
import lk.medichannel.exception.DuplicateResourceException;

import org.springframework.stereotype.Service;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SpecialisationService {

    private final SpecialisationRepository specialisationRepository;

    // Constructor Injection
    public SpecialisationService(
            SpecialisationRepository specialisationRepository) {
        this.specialisationRepository = specialisationRepository;
    }

    // 1. Create Specialisation
    @Transactional
    @CacheEvict(value = "specialisations", allEntries = true)
    public Specialisation createSpecialisation(
            Specialisation specialisation) {

        if (specialisation.getName() == null ||
                specialisation.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Specialisation name is required");
        }

        validateLengths(specialisation);

        String name = specialisation.getName().trim();

        if (specialisationRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException(
                    "Specialisation already exists: " + name);
        }

        specialisation.setName(name);

        return specialisationRepository.save(specialisation);
    }

    // 2. Update Specialisation
    @Transactional
    @CacheEvict(value = "specialisations", allEntries = true)
    public Specialisation updateSpecialisation(
            Long id,
            Specialisation updatedSpecialisation) {

        Specialisation existingSpecialisation =
                specialisationRepository.findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Specialisation not found with ID: " + id));

        if (updatedSpecialisation.getName() == null ||
                updatedSpecialisation.getName().isBlank()) {
            throw new IllegalArgumentException(
                    "Specialisation name is required");
        }

        validateLengths(updatedSpecialisation);

        String newName = updatedSpecialisation.getName().trim();

        if (specialisationRepository
                .existsByNameIgnoreCaseAndIdNot(newName, id)) {
            throw new DuplicateResourceException(
                    "Specialisation name already exists: " + newName);
        }

        existingSpecialisation.setName(newName);
        existingSpecialisation.setDescription(
                updatedSpecialisation.getDescription());
        existingSpecialisation.setActive(
                updatedSpecialisation.isActive());

        return specialisationRepository.save(existingSpecialisation);
    }

    // 3. Retrieve All Specialisations
    @Transactional(readOnly = true)
    @Cacheable("specialisations")
    public List<Specialisation> getAllSpecialisations() {

        return specialisationRepository.findAll();
    }

    // 4. Retrieve Specialisation by ID
    @Transactional(readOnly = true)
    public Specialisation getSpecialisationById(Long id) {

        return specialisationRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Specialisation not found with ID: " + id));
    }

    // 5. Search Specialisations by Name
    @Transactional(readOnly = true)
    public List<Specialisation> searchSpecialisations(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Search name is required");
        }

        return specialisationRepository
                .findByNameContainingIgnoreCase(name.trim());
    }

    // Validate field lengths
    private void validateLengths(Specialisation specialisation) {

        if (specialisation.getName().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Specialisation name cannot exceed 100 characters");
        }

        if (specialisation.getDescription() != null &&
                specialisation.getDescription().length() > 5000) {
            throw new IllegalArgumentException(
                    "Specialisation description cannot exceed 5000 characters");
        }
    }
}
