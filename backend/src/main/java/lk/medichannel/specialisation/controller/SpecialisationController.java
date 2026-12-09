
package lk.medichannel.specialisation.controller;

import lk.medichannel.specialisation.dto.SpecialisationRequest;
import lk.medichannel.specialisation.dto.SpecialisationResponse;
import lk.medichannel.specialisation.service.SpecialisationService;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/specialisations")
@Validated
public class SpecialisationController {

    private final SpecialisationService specialisationService;

    // Constructor Injection
    public SpecialisationController(
            SpecialisationService specialisationService) {

        this.specialisationService = specialisationService;
    }

    // 1. Create Specialisation
    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SpecialisationResponse> createSpecialisation(
            @Valid @RequestBody SpecialisationRequest request) {

        SpecialisationResponse createdSpecialisation =
                specialisationService.createSpecialisation(request);

        return new ResponseEntity<>(
                createdSpecialisation,
                HttpStatus.CREATED
        );
    }

    // 2. Update Specialisation
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SpecialisationResponse> updateSpecialisation(
            @Positive(message = "Specialisation ID must be positive")
            @PathVariable Long id,

            @Valid @RequestBody SpecialisationRequest request) {

        SpecialisationResponse updatedSpecialisation =
                specialisationService.updateSpecialisation(id, request);

        return ResponseEntity.ok(updatedSpecialisation);
    }


    // Activate or deactivate a specialisation without deleting its history.
    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SpecialisationResponse> updateSpecialisationStatus(
            @Positive(message = "Specialisation ID must be positive")
            @PathVariable Long id,
            @RequestParam boolean value) {

        return ResponseEntity.ok(
                specialisationService.updateSpecialisationStatus(id, value)
        );
    }

    // 3. Retrieve All Specialisations
    @GetMapping
    public ResponseEntity<List<SpecialisationResponse>> getAllSpecialisations() {

        List<SpecialisationResponse> specialisations =
                specialisationService.getAllSpecialisations();

        return ResponseEntity.ok(specialisations);
    }

    // 4. Retrieve Specialisation by ID
    @GetMapping("/{id}")
    public ResponseEntity<SpecialisationResponse> getSpecialisationById(
            @Positive(message = "Specialisation ID must be positive")
            @PathVariable Long id) {

        SpecialisationResponse specialisation =
                specialisationService.getSpecialisationById(id);

        return ResponseEntity.ok(specialisation);
    }

    // 5. Search Specialisations by Name
    @GetMapping("/search")
    public ResponseEntity<List<SpecialisationResponse>> searchSpecialisations(
            @NotBlank(message = "Search name is required")
            @Size(max = 100, message = "Search name cannot exceed 100 characters")
            @RequestParam String name) {

        List<SpecialisationResponse> specialisations =
                specialisationService.searchSpecialisations(name);

        return ResponseEntity.ok(specialisations);
    }
}
