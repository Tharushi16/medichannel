
package lk.medichannel.appointment.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

import lk.medichannel.appointment.dto.AppointmentRequest;
import lk.medichannel.appointment.dto.AppointmentResponse;
import lk.medichannel.appointment.dto.AppointmentStatusUpdateRequest;
import lk.medichannel.appointment.service.AppointmentService;
import lk.medichannel.security.CurrentUser;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/appointments")
@Validated
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(
            AppointmentService appointmentService
    ) {
        this.appointmentService = appointmentService;
    }

    // ---------------------------------------------------------
    // 1. CREATE APPOINTMENT
    // POST /api/appointments
    // ---------------------------------------------------------

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'MANAGER', 'ADMIN')")
    public ResponseEntity<AppointmentResponse> createAppointment(
            @Valid @RequestBody AppointmentRequest request,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        AppointmentResponse response =
                appointmentService.createAppointment(request, actor);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // ---------------------------------------------------------
    // 2. GET ALL APPOINTMENTS
    // GET /api/appointments
    // ---------------------------------------------------------

    @GetMapping
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<List<AppointmentResponse>> getAllAppointments(
            @AuthenticationPrincipal CurrentUser actor) {

        List<AppointmentResponse> appointments =
                appointmentService.getAllAppointments(actor);

        return ResponseEntity.ok(appointments);
    }

    // ---------------------------------------------------------
    // 3. GET APPOINTMENT BY ID
    // GET /api/appointments/{id}
    // ---------------------------------------------------------

    @GetMapping("/mine")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<AppointmentResponse>> getMyAppointments(
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                appointmentService.getMyAppointmentHistory(actor));
    }

    @GetMapping("/{id}")
    public ResponseEntity<AppointmentResponse> getAppointmentById(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        AppointmentResponse response =
                appointmentService.getAppointmentById(id, actor);

        return ResponseEntity.ok(response);
    }

    // ---------------------------------------------------------
    // 4. GET APPOINTMENTS BY SESSION
    // GET /api/appointments/session/{sessionId}
    // ---------------------------------------------------------

    @GetMapping("/session/{sessionId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<List<AppointmentResponse>> getAppointmentsBySession(
            @Positive @PathVariable Long sessionId,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        List<AppointmentResponse> appointments =
                appointmentService.getAppointmentsBySession(sessionId, actor);

        return ResponseEntity.ok(appointments);
    }

    // ---------------------------------------------------------
    // 5. GET PATIENT APPOINTMENT HISTORY
    // GET /api/appointments/patient/{patientId}
    // ---------------------------------------------------------

    @GetMapping("/patient/{patientId}")
    public ResponseEntity<List<AppointmentResponse>>
    getPatientAppointmentHistory(
            @Positive @PathVariable Long patientId,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        List<AppointmentResponse> appointments =
                appointmentService.getPatientAppointmentHistory(patientId, actor);

        return ResponseEntity.ok(appointments);
    }

    // ---------------------------------------------------------
    // 6. CANCEL APPOINTMENT
    // PATCH /api/appointments/{id}/cancel
    // ---------------------------------------------------------

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<AppointmentResponse> cancelAppointment(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        AppointmentResponse response =
                appointmentService.cancelAppointment(id, actor);

        return ResponseEntity.ok(response);
    }

    // ---------------------------------------------------------
    // 7. UPDATE APPOINTMENT STATUS
    // PATCH /api/appointments/{id}/status
    // ---------------------------------------------------------

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<AppointmentResponse> updateAppointmentStatus(
            @Positive @PathVariable Long id,
            @Valid @RequestBody AppointmentStatusUpdateRequest request,
            @AuthenticationPrincipal CurrentUser actor
    ) {

        AppointmentResponse response =
                appointmentService.updateAppointmentStatus(id, request, actor);

        return ResponseEntity.ok(response);
    }
}
