
package lk.medichannel.specialisation.controller;

import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.service.SpecialisationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.time.Duration;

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
    public ResponseEntity<Specialisation> createSpecialisation(
            @Valid @RequestBody Specialisation specialisation) {

        Specialisation createdSpecialisation =
                specialisationService.createSpecialisation(specialisation);

        return new ResponseEntity<>(
                createdSpecialisation,
                HttpStatus.CREATED
        );
    }

    // 2. Update Specialisation
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Specialisation> updateSpecialisation(
            @Positive @PathVariable Long id,
            @Valid @RequestBody Specialisation specialisation) {

        Specialisation updatedSpecialisation =
                specialisationService.updateSpecialisation(id, specialisation);

        return ResponseEntity.ok(updatedSpecialisation);
    }

    // 3. Retrieve All Specialisations
    @GetMapping
    public ResponseEntity<List<Specialisation>> getAllSpecialisations() {

        List<Specialisation> specialisations =
                specialisationService.getAllSpecialisations();

        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                .body(specialisations);
    }

    // 4. Retrieve Specialisation by ID
    @GetMapping("/{id}")
    public ResponseEntity<Specialisation> getSpecialisationById(
            @Positive @PathVariable Long id) {

        Specialisation specialisation =
                specialisationService.getSpecialisationById(id);

        return ResponseEntity.ok(specialisation);
    }

    // 5. Search Specialisations by Name
    @GetMapping("/search")
    public ResponseEntity<List<Specialisation>> searchSpecialisations(
            @NotBlank @Size(max = 100) @RequestParam String name) {

        List<Specialisation> specialisations =
                specialisationService.searchSpecialisations(name);

        return ResponseEntity.ok(specialisations);
    }
}
