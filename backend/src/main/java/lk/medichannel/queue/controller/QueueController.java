
package lk.medichannel.queue.controller;

import lk.medichannel.queue.dto.QueueResponse;
import lk.medichannel.queue.service.QueueService;
import lk.medichannel.security.CurrentUser;

import jakarta.validation.constraints.Positive;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/queue")
@Validated
public class QueueController {

    private final QueueService queueService;

    public QueueController(QueueService queueService) {
        this.queueService = queueService;
    }

    // Call next patient
    @PostMapping("/sessions/{sessionId}/next")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<QueueResponse> callNextPatient(
            @PathVariable
            @Positive(message = "Session ID must be a positive number")
            Long sessionId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.callNextPatient(sessionId, actor)
        );
    }

    // Mark patient as arrived
    @PatchMapping("/appointments/{appointmentId}/arrive")
    @PreAuthorize("hasAnyRole('CASHIER', 'MANAGER', 'ADMIN')")
    public ResponseEntity<QueueResponse> markPatientArrived(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.markPatientArrived(appointmentId, actor)
        );
    }

    // Complete appointment
    @PatchMapping("/appointments/{appointmentId}/complete")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<QueueResponse> completeAppointment(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.completeAppointment(appointmentId, actor)
        );
    }

    // Mark patient as no-show
    @PatchMapping("/appointments/{appointmentId}/no-show")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'CASHIER', 'ADMIN')")
    public ResponseEntity<QueueResponse> markPatientNoShow(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.markPatientNoShow(appointmentId, actor)
        );
    }

    // View full queue - authorized staff only
    @GetMapping("/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'CASHIER', 'ADMIN')")
    public ResponseEntity<List<QueueResponse>> getQueue(
            @PathVariable
            @Positive(message = "Session ID must be a positive number")
            Long sessionId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.getQueue(sessionId, actor)
        );
    }

    // View only the logged-in customer's own queue entry
    @GetMapping("/sessions/{sessionId}/mine")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<QueueResponse>> getMyQueue(
            @PathVariable
            @Positive(message = "Session ID must be a positive number")
            Long sessionId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                queueService.getPatientQueue(sessionId, actor)
        );
    }
}
