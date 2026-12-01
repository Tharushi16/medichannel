package lk.medichannel.manager.controller;

import jakarta.validation.constraints.Positive;
import lk.medichannel.appointment.dto.AppointmentResponse;
import lk.medichannel.appointment.dto.AppointmentStatusUpdateRequest;
import lk.medichannel.appointment.service.AppointmentService;
import lk.medichannel.manager.dto.ManagerOperationDtos;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.manager.service.ManagerOperationsService;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;
import lk.medichannel.manager.entity.Payment.PaymentMethod;
import lk.medichannel.manager.entity.Payment.PaymentStatus;
import lk.medichannel.session.entity.Session.SessionType;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/manager")
@PreAuthorize("hasRole('MANAGER')")
@Validated
public class ManagerOperationsController {

    private final ManagerOperationsService operations;
    private final AppointmentService appointmentService;

    public ManagerOperationsController(ManagerOperationsService operations,
                                       AppointmentService appointmentService) {
        this.operations = operations;
        this.appointmentService = appointmentService;
    }

    @GetMapping("/payments")
    public List<ManagerOperationDtos.PaymentResponse> payments() { return operations.listPayments(); }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public ManagerOperationDtos.PaymentResponse createPayment(
            @RequestBody ManagerOperationDtos.PaymentRequest request,
            @AuthenticationPrincipal CurrentUser actor) {
        return operations.createPayment(request, actor.id());
    }

    @PutMapping("/payments/{id}")
    public ManagerOperationDtos.PaymentResponse updatePayment(
            @Positive @PathVariable Long id,
            @RequestBody ManagerOperationDtos.PaymentRequest request,
            @AuthenticationPrincipal CurrentUser actor) {
        return operations.updatePayment(id, request, actor.id());
    }

    @GetMapping("/notices")
    public List<ManagerOperationDtos.NoticeResponse> notices() { return operations.listNotices(); }

    @PostMapping("/notices")
    @ResponseStatus(HttpStatus.CREATED)
    public ManagerOperationDtos.NoticeResponse createNotice(
            @RequestBody ManagerOperationDtos.NoticeRequest request,
            @AuthenticationPrincipal CurrentUser actor) {
        return operations.createNotice(request, actor.id());
    }

    @PutMapping("/notices/{id}")
    public ManagerOperationDtos.NoticeResponse updateNotice(
            @Positive @PathVariable Long id,
            @RequestBody ManagerOperationDtos.NoticeRequest request) {
        return operations.updateNotice(id, request);
    }

    @DeleteMapping("/notices/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivateNotice(@Positive @PathVariable Long id) { operations.deactivateNotice(id); }

    @GetMapping("/feedback")
    public List<ManagerOperationDtos.FeedbackResponse> feedback() { return operations.listFeedback(); }

    @PatchMapping("/feedback/{id}")
    public ManagerOperationDtos.FeedbackResponse updateFeedback(
            @Positive @PathVariable Long id,
            @RequestParam boolean approved,
            @RequestParam boolean hidden) {
        return operations.updateFeedback(id, approved, hidden);
    }

    @GetMapping("/patients")
    public List<ManagerOperationDtos.PatientOption> patients() { return operations.listPatients(); }

    @GetMapping("/appointments")
    public List<ManagerOperationDtos.AppointmentRow> appointments(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return operations.appointments(date);
    }

    @PatchMapping("/appointments/{id}/status")
    public AppointmentResponse updateAppointmentStatus(
            @Positive @PathVariable Long id,
            @RequestBody AppointmentStatusUpdateRequest request,
            @AuthenticationPrincipal CurrentUser actor) {
        return appointmentService.updateAppointmentStatus(id, request, actor);
    }

    @GetMapping("/reports")
    public ManagerOperationDtos.ReportSummary reports(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) @Positive Long doctorId,
            @RequestParam(required = false) AppointmentStatus appointmentStatus,
            @RequestParam(required = false) PaymentMethod paymentMethod,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(required = false) SessionType sessionType) {
        return operations.report(from, to, doctorId, appointmentStatus, paymentMethod, paymentStatus, sessionType);
    }
}
