
package lk.medichannel.consultation.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

import lk.medichannel.chat.dto.ChatDtos;
import lk.medichannel.chat.service.ChatService;
import lk.medichannel.consultation.dto.ConsultationDtos;
import lk.medichannel.consultation.service.ConsultationService;
import lk.medichannel.security.CurrentUser;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/consultations")
@PreAuthorize("hasAnyRole('CUSTOMER', 'DOCTOR')")
public class ConsultationController {

    private final ConsultationService consultations;
    private final ChatService chat;

    public ConsultationController(
            ConsultationService consultations,
            ChatService chat
    ) {
        this.consultations = consultations;
        this.chat = chat;
    }

    // ==========================================
    // OPEN CONSULTATION ROOM
    // DOCTOR ONLY
    // ==========================================

    @PostMapping("/appointment/{appointmentId}/open")
    @PreAuthorize("hasRole('DOCTOR')")
    public ConsultationDtos.Response open(
            @Positive @PathVariable Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest request
    ) {
        return consultations.open(
                appointmentId,
                actor,
                request
        );
    }

    // ==========================================
    // SAVE / COMPLETE CONSULTATION
    // DOCTOR ONLY
    // ==========================================

    @PutMapping("/appointment/{appointmentId}")
    @PreAuthorize("hasRole('DOCTOR')")
    public ConsultationDtos.Response save(
            @Positive @PathVariable Long appointmentId,
            @Valid @RequestBody ConsultationDtos.SaveRequest body,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest request
    ) {
        return consultations.save(
                appointmentId,
                body,
                actor,
                request
        );
    }

    // ==========================================
    // GET CONSULTATION RECORD
    // PATIENT OWNER OR TREATING DOCTOR
    // ==========================================

    @GetMapping("/appointment/{appointmentId}")
    public ConsultationDtos.Response get(
            @Positive @PathVariable Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest request
    ) {
        return consultations.getByAppointment(
                appointmentId,
                actor,
                request
        );
    }

    // ==========================================
    // GET PRIVATE CHAT MESSAGES
    // ==========================================

    @GetMapping("/{id}/messages")
    public List<ChatDtos.Response> messages(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor
    ) {
        return chat.list(id, actor);
    }

    // ==========================================
    // SEND PRIVATE CHAT MESSAGE
    // ==========================================

    @PostMapping("/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    public ChatDtos.Response send(
            @Positive @PathVariable Long id,
            @Valid @RequestBody ChatDtos.SendRequest body,
            @AuthenticationPrincipal CurrentUser actor
    ) {
        return chat.send(id, body, actor);
    }
}
