
package lk.medichannel.specialisation.service;

import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.repository.SpecialisationRepository;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;

import java.util.List;

@Service
public class SpecialisationService {

    private final SpecialisationRepository specialisationRepository;

    // Constructor Injection
    public SpecialisationService(SpecialisationRepository specialisationRepository) {
        this.specialisationRepository = specialisationRepository;
    }

    // 1. Create Specialisation
    @CacheEvict(value = "specialisations", allEntries = true)
    public Specialisation createSpecialisation(Specialisation specialisation) {

        if (specialisation.getName() == null ||
                specialisation.getName().isBlank()) {
            throw new IllegalArgumentException("Specialisation name is required");
        }

        validateLengths(specialisation);

        if (specialisationRepository.existsByNameIgnoreCase(
                specialisation.getName().trim())) {
            throw new IllegalArgumentException("Specialisation already exists");
        }

        specialisation.setName(specialisation.getName().trim());

        return specialisationRepository.save(specialisation);
    }

    // 2. Update Specialisation
    @CacheEvict(value = "specialisations", allEntries = true)
    public Specialisation updateSpecialisation(Long id,
                                               Specialisation updatedSpecialisation) {

        Specialisation existingSpecialisation =
                specialisationRepository.findById(id)
                        .orElseThrow(() ->
                                 new EntityNotFoundException("Specialisation not found with ID: " + id));

        if (updatedSpecialisation.getName() == null ||
                updatedSpecialisation.getName().isBlank()) {
            throw new IllegalArgumentException("Specialisation name is required");
        }

        validateLengths(updatedSpecialisation);

        String newName = updatedSpecialisation.getName().trim();

        if (specialisationRepository
                .existsByNameIgnoreCaseAndIdNot(newName, id)) {
             throw new IllegalArgumentException("Specialisation name already exists");
        }

        existingSpecialisation.setName(newName);
        existingSpecialisation.setDescription(
                updatedSpecialisation.getDescription());
        existingSpecialisation.setActive(
                updatedSpecialisation.isActive());

        return specialisationRepository.save(existingSpecialisation);
    }

    // 3. Retrieve All Specialisations
    @Cacheable("specialisations")
    public List<Specialisation> getAllSpecialisations() {

        return specialisationRepository.findAll();
    }

    // 4. Retrieve Specialisation by ID
    public Specialisation getSpecialisationById(Long id) {

        return specialisationRepository.findById(id)
                .orElseThrow(() ->
                                 new EntityNotFoundException("Specialisation not found with ID: " + id));
    }

    // 5. Search Specialisations by Name
    public List<Specialisation> searchSpecialisations(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Search name is required");
        }

        return specialisationRepository
                .findByNameContainingIgnoreCase(name.trim());
    }

    private void validateLengths(Specialisation specialisation) {
        if (specialisation.getName().trim().length() > 100) {
            throw new IllegalArgumentException(
                    "Specialisation name cannot exceed 100 characters");
        }

        if (specialisation.getDescription() != null
                && specialisation.getDescription().length() > 5000) {
            throw new IllegalArgumentException(
                    "Specialisation description cannot exceed 5000 characters");
        }
    }
}
