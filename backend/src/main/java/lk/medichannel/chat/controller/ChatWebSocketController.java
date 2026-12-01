package lk.medichannel.chat.controller;

import lk.medichannel.chat.dto.ChatDtos;
import lk.medichannel.chat.service.ChatService;
import lk.medichannel.security.CurrentUser;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Controller;

/** Saves each message before broadcasting it, so a disconnected client cannot lose history. */
@Controller
public class ChatWebSocketController {
    private final ChatService chat;
    private final SimpMessagingTemplate messaging;

    public ChatWebSocketController(ChatService chat, SimpMessagingTemplate messaging) {
        this.chat = chat;
        this.messaging = messaging;
    }

    @MessageMapping("/consultations/{consultationId}/send")
    public void send(@DestinationVariable Long consultationId,
                     ChatDtos.SendRequest request,
                     Authentication authentication) {
        CurrentUser actor = (CurrentUser) authentication.getPrincipal();
        ChatDtos.Response response = chat.send(consultationId, request, actor);
        messaging.convertAndSend("/topic/consultations/" + consultationId, response);
    }

    /** Broadcasts ephemeral typing state only to the authorized consultation topic. */
    @MessageMapping("/consultations/{consultationId}/typing")
    public void typing(@DestinationVariable Long consultationId,
                       ChatDtos.TypingRequest request,
                       Authentication authentication) {
        CurrentUser actor = (CurrentUser) authentication.getPrincipal();
        chat.assertCanAccess(consultationId, actor);
        messaging.convertAndSend("/topic/consultations/" + consultationId,
                new ChatDtos.TypingResponse(actor.id(), request.typing()));
    }
}
