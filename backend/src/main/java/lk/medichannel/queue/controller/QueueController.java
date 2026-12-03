
package lk.medichannel.queue.controller;

import lk.medichannel.queue.dto.QueueResponse;
import lk.medichannel.queue.service.QueueService;

import jakarta.validation.constraints.Positive;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
            Long sessionId) {

        return ResponseEntity.ok(
                queueService.callNextPatient(sessionId)
        );
    }

    // Mark patient as arrived
    @PatchMapping("/appointments/{appointmentId}/arrive")
    @PreAuthorize("hasAnyRole('CASHIER', 'MANAGER', 'ADMIN')")
    public ResponseEntity<QueueResponse> markPatientArrived(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId) {

        return ResponseEntity.ok(
                queueService.markPatientArrived(appointmentId)
        );
    }

    // Complete appointment
    @PatchMapping("/appointments/{appointmentId}/complete")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<QueueResponse> completeAppointment(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId) {

        return ResponseEntity.ok(
                queueService.completeAppointment(appointmentId)
        );
    }

    // Mark patient as no-show
    @PatchMapping("/appointments/{appointmentId}/no-show")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'CASHIER', 'ADMIN')")
    public ResponseEntity<QueueResponse> markPatientNoShow(
            @PathVariable
            @Positive(message = "Appointment ID must be a positive number")
            Long appointmentId) {

        return ResponseEntity.ok(
                queueService.markPatientNoShow(appointmentId)
        );
    }

    // View queue
    @GetMapping("/sessions/{sessionId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'CASHIER', 'ADMIN')")
    public ResponseEntity<List<QueueResponse>> getQueue(
            @PathVariable
            @Positive(message = "Session ID must be a positive number")
            Long sessionId) {

        return ResponseEntity.ok(
                queueService.getQueue(sessionId)
        );
    }
}
