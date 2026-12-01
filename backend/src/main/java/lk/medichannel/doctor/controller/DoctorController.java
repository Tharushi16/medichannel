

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
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.time.Duration;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/doctors")
@Validated
public class DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    // Get all doctors
    @GetMapping
    public ResponseEntity<List<Doctor>> getAllDoctors() {
        return ResponseEntity.ok(doctorService.getAllDoctors());
    }

    // Search doctors
    @GetMapping("/search")
    public ResponseEntity<List<Doctor>> searchDoctors(
            @RequestParam @NotBlank @Size(max = 100) String keyword) {

        return ResponseEntity.ok(
                doctorService.searchDoctors(keyword));
    }

    // Get doctors by specialisation
    @GetMapping("/specialisation/{specialisationId}")
    public ResponseEntity<List<Doctor>> getDoctorsBySpecialisation(
            @Positive @PathVariable Long specialisationId) {

        return ResponseEntity.ok(
                doctorService.getDoctorsBySpecialisation(specialisationId));
    }

    // Get active doctors
    @GetMapping("/active")
    public ResponseEntity<List<Doctor>> getActiveDoctors() {
        return ResponseEntity.ok(doctorService.getActiveDoctors());
    }

    /** Public patient-facing doctor search data without encrypted database fields. */
    @GetMapping("/public")
    public ResponseEntity<List<DoctorPublicResponse>> getPublicDoctors() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                .body(doctorService.getPublicDoctors());
    }

    @GetMapping("/public/search")
    public ResponseEntity<List<DoctorSearchResponse>> searchPublic(
            @RequestParam(required = false) @Size(max = 100) String name,
            @RequestParam(required = false) @Positive Long specialisationId,
            @RequestParam(required = false) @org.springframework.format.annotation.DateTimeFormat(iso = org.springframework.format.annotation.DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Session.SessionType sessionType) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(1)).cachePublic())
                .body(doctorService.searchPublic(name, specialisationId, date, sessionType));
    }

    // Get doctor by ID
    @GetMapping("/{id}")
    public ResponseEntity<Doctor> getDoctorById(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(doctorService.getDoctorById(id));
    }

    // Create doctor
    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> createDoctor(
            @Valid @RequestBody Doctor doctor) {

        Doctor createdDoctor = doctorService.createDoctor(doctor);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(createdDoctor);
    }

    // Update doctor
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctor(
            @Positive @PathVariable Long id,
            @Valid @RequestBody Doctor doctor) {

        return ResponseEntity.ok(
                doctorService.updateDoctor(id, doctor));
    }

    // Deactivate doctor
    @PatchMapping("/{id}/deactivate")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> deactivateDoctor(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.deactivateDoctor(id));
    }

    @PatchMapping("/{id}/active")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> setActive(
            @Positive @PathVariable Long id,
            @RequestParam boolean value) {
        return ResponseEntity.ok(doctorService.setActive(id, value));
    }

    // Get consultation fee
    @GetMapping("/{id}/fee")
    public ResponseEntity<BigDecimal> getDoctorFee(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.getDoctorFee(id));
    }

    // Update consultation fee
    @PutMapping("/{id}/fee")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctorFee(
            @Positive @PathVariable Long id,
            @RequestParam
            @DecimalMin(value = "0.00")
            @Digits(integer = 10, fraction = 2)
            BigDecimal fee) {

        return ResponseEntity.ok(
                doctorService.updateDoctorFee(id, fee));
    }

    // Get qualifications
    @GetMapping("/{id}/qualifications")
    public ResponseEntity<String> getDoctorQualifications(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(
                doctorService.getDoctorQualifications(id));
    }

    // Update qualifications
    @PutMapping("/{id}/qualifications")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<Doctor> updateDoctorQualifications(
            @Positive @PathVariable Long id,
            @RequestParam @NotBlank @Size(max = 10000)
            String qualifications) {

        return ResponseEntity.ok(
                doctorService.updateDoctorQualifications(
                        id, qualifications));
    }

}
