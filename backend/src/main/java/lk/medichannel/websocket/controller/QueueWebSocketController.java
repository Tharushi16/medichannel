
package lk.medichannel.websocket.controller;

import lk.medichannel.websocket.dto.QueueUpdateMessage;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class QueueWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    public QueueWebSocketController(
            SimpMessagingTemplate messagingTemplate
    ) {
        this.messagingTemplate = messagingTemplate;
    }

    // Broadcast live queue updates to a specific session
    public void broadcastQueueUpdate(QueueUpdateMessage message) {

        if (message == null || message.sessionId() == null) {
            throw new IllegalArgumentException(
                    "Queue update and session ID are required"
            );
        }

        String destination = "/topic/queue/" + message.sessionId();

        messagingTemplate.convertAndSend(
                destination,
                message
        );
    }
}
