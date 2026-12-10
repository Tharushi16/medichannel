
package lk.medichannel.specialisation.service;

import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.dto.SpecialisationRequest;
import lk.medichannel.specialisation.dto.SpecialisationResponse;
import lk.medichannel.specialisation.repository.SpecialisationRepository;

import lk.medichannel.exception.SpecialisationNotFoundException;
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
    public SpecialisationResponse createSpecialisation(
            SpecialisationRequest request) {

        validateRequest(request);

        String name = request.getName().trim();

        validateName(name);

        if (specialisationRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException(
                    "Specialisation already exists: " + name
            );
        }

        Specialisation specialisation = new Specialisation();

        specialisation.setName(name);
        specialisation.setDescription(
                normalizeDescription(request.getDescription())
        );
        specialisation.setActive(true);

        Specialisation savedSpecialisation =
                specialisationRepository.save(specialisation);

        return toResponse(savedSpecialisation);
    }

    // 2. Update Specialisation
    @Transactional
    @CacheEvict(value = "specialisations", allEntries = true)
    public SpecialisationResponse updateSpecialisation(
            Long id,
            SpecialisationRequest request) {

        validateId(id);
        validateRequest(request);

        Specialisation existingSpecialisation =
                getSpecialisationEntityById(id);

        String newName = request.getName().trim();

        validateName(newName);

        if (specialisationRepository
                .existsByNameIgnoreCaseAndIdNot(newName, id)) {

            throw new DuplicateResourceException(
                    "Specialisation name already exists: " + newName
            );
        }

        existingSpecialisation.setName(newName);

        existingSpecialisation.setDescription(
                normalizeDescription(request.getDescription())
        );

        Specialisation updatedSpecialisation =
                specialisationRepository.save(existingSpecialisation);

        return toResponse(updatedSpecialisation);
    }


    // Activate/deactivate without deleting the specialisation record.
    @Transactional
    @CacheEvict(value = "specialisations", allEntries = true)
    public SpecialisationResponse updateSpecialisationStatus(
            Long id,
            boolean active) {

        validateId(id);
        Specialisation existingSpecialisation =
                getSpecialisationEntityById(id);
        existingSpecialisation.setActive(active);
        Specialisation savedSpecialisation =
                specialisationRepository.save(existingSpecialisation);
        return toResponse(savedSpecialisation);
    }

    // 3. Retrieve All Specialisations
    @Transactional(readOnly = true)
    @Cacheable("specialisations")
    public List<SpecialisationResponse> getAllSpecialisations() {

        return specialisationRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // 4. Retrieve Specialisation by ID
    @Transactional(readOnly = true)
    public SpecialisationResponse getSpecialisationById(Long id) {

        validateId(id);

        Specialisation specialisation =
                getSpecialisationEntityById(id);

        return toResponse(specialisation);
    }

    // 5. Search Specialisations by Name
    @Transactional(readOnly = true)
    public List<SpecialisationResponse> searchSpecialisations(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Search name is required."
            );
        }

        String keyword = name.trim();

        if (keyword.length() > 100) {
            throw new IllegalArgumentException(
                    "Search name cannot exceed 100 characters."
            );
        }

        return specialisationRepository
                .findByNameContainingIgnoreCase(keyword)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    // 6. Retrieve entity by ID
    private Specialisation getSpecialisationEntityById(Long id) {

        return specialisationRepository.findById(id)
                .orElseThrow(() ->
                        new SpecialisationNotFoundException(id)
                );
    }

    // 7. Validate request
    private void validateRequest(SpecialisationRequest request) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Specialisation request cannot be empty."
            );
        }

        if (request.getName() == null ||
                request.getName().isBlank()) {

            throw new IllegalArgumentException(
                    "Specialisation name is required."
            );
        }

        if (request.getDescription() != null &&
                request.getDescription().length() > 5000) {

            throw new IllegalArgumentException(
                    "Specialisation description cannot exceed 5000 characters."
            );
        }
    }

    // 8. Validate specialisation name
    private void validateName(String name) {

        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException(
                    "Specialisation name is required."
            );
        }

        if (name.length() > 100) {
            throw new IllegalArgumentException(
                    "Specialisation name cannot exceed 100 characters."
            );
        }
    }

    // 9. Validate ID
    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    "Specialisation ID must be a positive number."
            );
        }
    }

    // 10. Normalize description
    private String normalizeDescription(String description) {

        if (description == null || description.isBlank()) {
            return null;
        }

        return description.trim();
    }

    // 11. Convert Entity into Response DTO
    private SpecialisationResponse toResponse(
            Specialisation specialisation) {

        return new SpecialisationResponse(
                specialisation.getId(),
                specialisation.getName(),
                specialisation.getDescription(),
                specialisation.isActive(),
                specialisation.getCreatedAt()
        );
    }
}
