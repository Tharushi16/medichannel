
package lk.medichannel.doctor.controller;

import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.dto.DoctorPublicResponse;
import lk.medichannel.doctor.dto.DoctorSearchResponse;
import lk.medichannel.doctor.service.DoctorService;

import lk.medichannel.session.entity.Session;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;

import org.springframework.security.access.prepost.PreAuthorize;

import org.springframework.validation.annotation.Validated;
import org.springframework.format.annotation.DateTimeFormat;

import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.time.Duration;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/doctors")
@Validated
public class
DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    // 1. Get all doctors
    @GetMapping
    public ResponseEntity<List<Doctor>> getAllDoctors() {

        return ResponseEntity.ok(
                doctorService.getAllDoctors()
        );
    }

    // 2. Search doctors
    @GetMapping("/search")
    public ResponseEntity<List<Doctor>> searchDoctors(

            @RequestParam
            @NotBlank(message = "Search keyword cannot be empty")
            @Size(max = 100, message = "Search keyword cannot exceed 100 characters")
            String keyword) {

        return ResponseEntity.ok(
                doctorService.searchDoctors(keyword)
        );
    }

    // 3. Get doctors by specialisation
    @GetMapping("/specialisation/{specialisationId}")
    public ResponseEntity<List<Doctor>> getDoctorsBySpecialisation(

            @Positive(message = "Specialisation ID must be positive")
            @PathVariable Long specialisationId) {

        return ResponseEntity.ok(
                doctorService.getDoctorsBySpecialisation(specialisationId)
        );
    }

    // 4. Get active doctors
    @GetMapping("/active")
    public ResponseEntity<List<Doctor>> getActiveDoctors() {

        return ResponseEntity.ok(
                doctorService.getActiveDoctors()
        );
    }

    // 5. Public doctor profiles
    @GetMapping("/public")
    public ResponseEntity<List<DoctorPublicResponse>> getPublicDoctors() {

        return ResponseEntity.ok()
                .cacheControl(
                        CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic()
                )
                .body(doctorService.getPublicDoctors());
    }

    // 6. Search public doctors with available sessions
    @GetMapping("/public/search")
    public ResponseEntity<List<DoctorSearchResponse>> searchPublic(

            @RequestParam(required = false)
            @Size(max = 100, message = "Name cannot exceed 100 characters")
            String name,

            @RequestParam(required = false)
            @Positive(message = "Specialisation ID must be positive")
            Long specialisationId,

            @RequestParam(required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate date,

            @RequestParam(required = false)
            Session.SessionType sessionType) {

        return ResponseEntity.ok()
                .cacheControl(
                        CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic()
                )
                .body(
                        doctorService.searchPublic(
                                name,
                                specialisationId,
                                date,
                                sessionType
                        )
                );
    }

    // 7. Get doctor by ID
    @GetMapping("/{id}")
    public ResponseEntity<Doctor> getDoctorById(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.getDoctorById(id)
        );
    }

    // 8. Create doctor
    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> createDoctor(

            @Valid
            @RequestBody Doctor doctor) {

        Doctor createdDoctor = doctorService.createDoctor(doctor);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(createdDoctor);
    }

    // 9. Update doctor
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctor(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id,

            @Valid
            @RequestBody Doctor doctor) {

        return ResponseEntity.ok(
                doctorService.updateDoctor(id, doctor)
        );
    }

    // 10. Deactivate doctor
    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> deactivateDoctor(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.deactivateDoctor(id)
        );
    }

    // 11. Activate or deactivate doctor
    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> setActive(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id,

            @RequestParam
            @NotNull(message = "Active value is required")
            Boolean value) {

        return ResponseEntity.ok(
                doctorService.setActive(id, value)
        );
    }

    // 12. Get consultation fee
    @GetMapping("/{id}/fee")
    public ResponseEntity<BigDecimal> getDoctorFee(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.getDoctorFee(id)
        );
    }

    // 13. Update consultation fee
    @PutMapping("/{id}/fee")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctorFee(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id,

            @RequestParam
            @DecimalMin(value = "0.00", message = "Fee cannot be negative")
            @Digits(
                    integer = 10,
                    fraction = 2,
                    message = "Fee must have maximum 10 integer digits and 2 decimal places"
            )
            BigDecimal fee) {

        return ResponseEntity.ok(
                doctorService.updateDoctorFee(id, fee)
        );
    }

    // 14. Get doctor qualifications
    @GetMapping("/{id}/qualifications")
    public ResponseEntity<String> getDoctorQualifications(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.getDoctorQualifications(id)
        );
    }

    // 15. Update doctor qualifications
    @PutMapping("/{id}/qualifications")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctorQualifications(

            @Positive(message = "Doctor ID must be positive")
            @PathVariable Long id,

            @RequestParam
            @NotBlank(message = "Qualifications cannot be empty")
            @Size(
                    max = 10000,
                    message = "Qualifications cannot exceed 10000 characters"
            )
            String qualifications) {

        return ResponseEntity.ok(
                doctorService.updateDoctorQualifications(
                        id,
                        qualifications
                )
        );
    }
}
