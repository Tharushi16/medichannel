package lk.medichannel.websocket.controller;

import lk.medichannel.patient.PatientRepository;
import lk.medichannel.websocket.dto.QueueUpdateMessage;
import lk.medichannel.websocket.dto.PatientQueueUpdateMessage;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class QueueWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;
    private final PatientRepository patientRepository;

    public QueueWebSocketController(
            SimpMessagingTemplate messagingTemplate,
            PatientRepository patientRepository
    ) {
        this.messagingTemplate = messagingTemplate;
        this.patientRepository = patientRepository;
    }

    /**
     * Send a queue update only to the user who owns the appointment.
     *
     * The internal message contains patientId, but that identifier
     * is deliberately excluded from the message sent to the browser.
     */
    public void broadcastQueueUpdate(QueueUpdateMessage message) {

        if (message == null
                || message.sessionId() == null
                || message.patientId() == null
                || message.appointmentId() == null) {

            throw new IllegalArgumentException(
                    "Queue update, session, appointment and patient IDs are required"
            );
        }

        patientRepository.findById(message.patientId())
                .ifPresent(patient -> {

                    Long userId = patient.getUserId();

                    if (userId == null) {
                        return;
                    }

                    PatientQueueUpdateMessage privateMessage =
                            new PatientQueueUpdateMessage(
                                    message.eventType(),
                                    message.appointmentId(),
                                    message.sessionId(),
                                    message.appointmentNumber(),
                                    message.appointmentStatus(),
                                    message.nowServingNumber(),
                                    message.arrivedAt(),
                                    message.estimatedAt(),
                                    message.eventTime()
                            );

                    messagingTemplate.convertAndSendToUser(
                            String.valueOf(userId),
                            "/queue/queue-updates",
                            privateMessage
                    );
                });
    }
}