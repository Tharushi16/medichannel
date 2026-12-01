
package lk.medichannel.queue.controller;

import lk.medichannel.queue.dto.QueueResponse;
import lk.medichannel.queue.service.QueueService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/queue")
public class QueueController {

    private final QueueService queueService;

    public QueueController(QueueService queueService) {
        this.queueService = queueService;
    }

    // Call next patient
    @PostMapping("/sessions/{sessionId}/next")
    public ResponseEntity<QueueResponse> callNextPatient(
            @PathVariable Long sessionId
    ) {
        return ResponseEntity.ok(
                queueService.callNextPatient(sessionId)
        );
    }

    // Mark patient as arrived
    @PatchMapping("/appointments/{appointmentId}/arrive")
    public ResponseEntity<QueueResponse> markPatientArrived(
            @PathVariable Long appointmentId
    ) {
        return ResponseEntity.ok(
                queueService.markPatientArrived(appointmentId)
        );
    }

    // Complete consultation
    @PatchMapping("/appointments/{appointmentId}/complete")
    public ResponseEntity<QueueResponse> completeAppointment(
            @PathVariable Long appointmentId
    ) {
        return ResponseEntity.ok(
                queueService.completeAppointment(appointmentId)
        );
    }

    // Mark patient as no-show
    @PatchMapping("/appointments/{appointmentId}/no-show")
    public ResponseEntity<QueueResponse> markPatientNoShow(
            @PathVariable Long appointmentId
    ) {
        return ResponseEntity.ok(
                queueService.markPatientNoShow(appointmentId)
        );
    }

    // Get current session queue
    @GetMapping("/sessions/{sessionId}")
    public ResponseEntity<List<QueueResponse>> getQueue(
            @PathVariable Long sessionId
    ) {
        return ResponseEntity.ok(
                queueService.getQueue(sessionId)
        );
    }
}
