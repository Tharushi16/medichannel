package lk.medichannel.consultation.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lk.medichannel.chat.dto.ChatDtos;
import lk.medichannel.chat.service.ChatService;
import lk.medichannel.consultation.dto.ConsultationDtos;
import lk.medichannel.consultation.service.ConsultationService;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Patient-facing read endpoints use the same ownership checks as Doctor endpoints. */
@RestController
@RequestMapping("/api/consultations")
public class ConsultationController {
    private final ConsultationService consultations;
    private final ChatService chat;

    public ConsultationController(ConsultationService consultations, ChatService chat) {
        this.consultations = consultations;
        this.chat = chat;
    }

    @GetMapping("/appointment/{appointmentId}")
    public ConsultationDtos.Response get(@Positive @PathVariable Long appointmentId,
                                         @AuthenticationPrincipal CurrentUser actor,
                                         HttpServletRequest request) {
        return consultations.getByAppointment(appointmentId, actor, request);
    }

    @GetMapping("/{id}/messages")
    public List<ChatDtos.Response> messages(@Positive @PathVariable Long id,
                                            @AuthenticationPrincipal CurrentUser actor) {
        return chat.list(id, actor);
    }

    @PostMapping("/{id}/messages")
    public ChatDtos.Response send(@Positive @PathVariable Long id,
                                  @Valid @RequestBody ChatDtos.SendRequest body,
                                  @AuthenticationPrincipal CurrentUser actor) {
        return chat.send(id, body, actor);
    }
}
