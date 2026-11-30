package lk.medichannel.doctor.controller;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lk.medichannel.appointment.dto.AppointmentResponse;
import lk.medichannel.appointment.dto.AppointmentStatusUpdateRequest;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.service.AppointmentService;
import lk.medichannel.chat.dto.ChatDtos;
import lk.medichannel.chat.service.ChatService;
import lk.medichannel.consultation.dto.ConsultationDtos;
import lk.medichannel.consultation.service.ConsultationService;
import lk.medichannel.doctor.dto.DoctorWorkspaceDtos;
import lk.medichannel.doctor.service.DoctorWorkspaceService;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.time.TimeZoneService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/doctor")
@PreAuthorize("hasRole('DOCTOR')")
@Validated
public class DoctorWorkspaceController {
    private final DoctorWorkspaceService workspace;
    private final AppointmentService appointmentService;
    private final ConsultationService consultationService;
    private final ChatService chatService;
    private final TimeZoneService timeZones;

    public DoctorWorkspaceController(DoctorWorkspaceService workspace, AppointmentService appointmentService,
                                     ConsultationService consultationService, ChatService chatService,
                                     TimeZoneService timeZones) {
        this.workspace = workspace;
        this.appointmentService = appointmentService;
        this.consultationService = consultationService;
        this.chatService = chatService;
        this.timeZones = timeZones;
    }

    @GetMapping("/overview")
    public DoctorWorkspaceDtos.Overview overview(@AuthenticationPrincipal CurrentUser actor,
                                                  @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return workspace.overview(actor, date == null ? LocalDate.now(timeZones.businessZone()) : date);
    }

    @GetMapping("/sessions")
    public List<DoctorWorkspaceDtos.SessionView> sessions(@AuthenticationPrincipal CurrentUser actor,
                                                          @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return workspace.sessions(actor, date == null ? LocalDate.now(timeZones.businessZone()) : date);
    }

    @GetMapping("/patients")
    public List<DoctorWorkspaceDtos.Patient> patients(@AuthenticationPrincipal CurrentUser actor,
                                                       @RequestParam(required = false) String search) {
        return workspace.patients(actor, search);
    }

    @PatchMapping("/appointments/{id}/status")
    public AppointmentResponse status(@Positive @PathVariable Long id,
                                      @Valid @RequestBody AppointmentStatusUpdateRequest request,
                                      @AuthenticationPrincipal CurrentUser actor) {
        return appointmentService.updateAppointmentStatus(id, request, actor);
    }

    @GetMapping("/appointments/{id}/consultation")
    public ConsultationDtos.Response consultation(@Positive @PathVariable Long id,
                                                   @AuthenticationPrincipal CurrentUser actor,
                                                   HttpServletRequest request) {
        return consultationService.getByAppointment(id, actor, request);
    }

    @PutMapping("/appointments/{id}/consultation")
    public ConsultationDtos.Response saveConsultation(@Positive @PathVariable Long id,
                                                       @Valid @RequestBody ConsultationDtos.SaveRequest body,
                                                       @AuthenticationPrincipal CurrentUser actor,
                                                       HttpServletRequest request) {
        return consultationService.save(id, body, actor, request);
    }

    @PostMapping("/appointments/{id}/consultation/open")
    public ConsultationDtos.Response openConsultation(@Positive @PathVariable Long id,
                                                       @AuthenticationPrincipal CurrentUser actor,
                                                       HttpServletRequest request) {
        return consultationService.open(id, actor, request);
    }

    @GetMapping("/consultations/{id}/messages")
    public List<ChatDtos.Response> messages(@Positive @PathVariable Long id,
                                            @AuthenticationPrincipal CurrentUser actor) {
        return chatService.list(id, actor);
    }

    @PostMapping("/consultations/{id}/messages")
    public ChatDtos.Response sendMessage(@Positive @PathVariable Long id,
                                          @Valid @RequestBody ChatDtos.SendRequest body,
                                          @AuthenticationPrincipal CurrentUser actor) {
        return chatService.send(id, body, actor);
    }
}
