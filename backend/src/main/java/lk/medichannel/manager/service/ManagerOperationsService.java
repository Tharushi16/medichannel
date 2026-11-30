package lk.medichannel.manager.service;

import jakarta.persistence.EntityNotFoundException;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.manager.dto.ManagerOperationDtos;
import lk.medichannel.manager.entity.Feedback;
import lk.medichannel.manager.entity.Notice;
import lk.medichannel.manager.entity.Payment;
import lk.medichannel.manager.repository.FeedbackRepository;
import lk.medichannel.manager.repository.NoticeRepository;
import lk.medichannel.manager.repository.PaymentRepository;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.util.List;

@Service
public class ManagerOperationsService {

    private static final ZoneId SRI_LANKA_ZONE = ZoneId.of("Asia/Colombo");

    private final PaymentRepository payments;
    private final NoticeRepository notices;
    private final FeedbackRepository feedback;
    private final AppointmentRepository appointments;
    private final SessionRepository sessions;
    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;

    public ManagerOperationsService(
            PaymentRepository payments,
            NoticeRepository notices,
            FeedbackRepository feedback,
            AppointmentRepository appointments,
            SessionRepository sessions,
            PatientRepository patients,
            UserRepository users,
            CryptoService crypto
    ) {
        this.payments = payments;
        this.notices = notices;
        this.feedback = feedback;
        this.appointments = appointments;
        this.sessions = sessions;
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
    }

    public List<ManagerOperationDtos.PaymentResponse> listPayments() {
        return payments.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(this::paymentResponse).toList();
    }

    @Transactional
    public ManagerOperationDtos.PaymentResponse createPayment(
            ManagerOperationDtos.PaymentRequest request,
            Long actorId
    ) {
        validatePaymentRequest(request);
        if (payments.findByAppointmentId(request.appointmentId()).isPresent()) {
            throw new IllegalArgumentException("A payment already exists for this appointment.");
        }

        Appointment appointment = appointment(request.appointmentId());
        Payment payment = new Payment();
        payment.setAppointmentId(appointment.getId());
        payment.setAmount(request.amount());
        payment.setRecordedBy(actorId);
        applyPaymentState(payment, appointment, request.paymentStatus(), request.paymentMethod());
        return paymentResponse(payments.save(payment));
    }

    @Transactional
    public ManagerOperationDtos.PaymentResponse updatePayment(
            Long id,
            ManagerOperationDtos.PaymentRequest request
    ) {
        validatePaymentRequest(request);
        Payment payment = payments.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Payment not found."));
        Appointment appointment = appointment(payment.getAppointmentId());
        payment.setAmount(request.amount());
        applyPaymentState(payment, appointment, request.paymentStatus(), request.paymentMethod());
        return paymentResponse(payments.save(payment));
    }

    public List<ManagerOperationDtos.NoticeResponse> listNotices() {
        return notices.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(this::noticeResponse).toList();
    }

    @Transactional
    public ManagerOperationDtos.NoticeResponse createNotice(
            ManagerOperationDtos.NoticeRequest request,
            Long actorId
    ) {
        validateNotice(request);
        Notice notice = new Notice();
        notice.setCreatedBy(actorId);
        copyNotice(notice, request);
        return noticeResponse(notices.save(notice));
    }

    @Transactional
    public ManagerOperationDtos.NoticeResponse updateNotice(
            Long id,
            ManagerOperationDtos.NoticeRequest request
    ) {
        validateNotice(request);
        Notice notice = notices.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Notice not found."));
        copyNotice(notice, request);
        return noticeResponse(notices.save(notice));
    }

    @Transactional
    public void deactivateNotice(Long id) {
        Notice notice = notices.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Notice not found."));
        notice.setActive(false);
        notices.save(notice);
    }

    public List<ManagerOperationDtos.FeedbackResponse> listFeedback() {
        return feedback.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(this::feedbackResponse).toList();
    }

    @Transactional
    public ManagerOperationDtos.FeedbackResponse updateFeedback(
            Long id,
            boolean approved,
            boolean hidden
    ) {
        Feedback item = feedback.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Feedback not found."));
        item.setApproved(approved);
        item.setHidden(hidden);
        return feedbackResponse(feedback.save(item));
    }

    public List<ManagerOperationDtos.PatientOption> listPatients() {
        return patients.findAll(Sort.by("id")).stream()
                .map(patient -> new ManagerOperationDtos.PatientOption(
                        patient.getId(), userName(patient.getUserId()), decrypt(patient.getPhoneEncrypted())))
                .toList();
    }

    public List<ManagerOperationDtos.AppointmentRow> appointments(LocalDate date) {
        return sessions.findBySessionDate(date).stream()
                .flatMap(session -> appointments.findBySessionIdOrderByAppointmentNumberAsc(session.getId()).stream()
                        .map(item -> new ManagerOperationDtos.AppointmentRow(
                                item.getId(), item.getSessionId(), item.getPatientId(),
                                patientName(item.getPatientId()), session.getDoctorId(),
                                item.getAppointmentNumber(), session.getSessionDate(),
                                session.getStartTime(), item.getAppointmentStatus().name())))
                .toList();
    }

    public ManagerOperationDtos.ReportSummary report() {
        List<Appointment> appointmentRows = appointments.findAll();
        List<Payment> paymentRows = payments.findAll();
        List<Feedback> feedbackRows = feedback.findAll();

        return new ManagerOperationDtos.ReportSummary(
                appointmentRows.size(),
                appointmentRows.stream().filter(a -> a.getAppointmentStatus() == Appointment.AppointmentStatus.COMPLETED).count(),
                appointmentRows.stream().filter(a -> a.getAppointmentStatus() == Appointment.AppointmentStatus.CANCELLED).count(),
                appointmentRows.stream().filter(a -> a.getAppointmentStatus() == Appointment.AppointmentStatus.NO_SHOW).count(),
                paymentRows.stream().filter(p -> p.getPaymentStatus() == Payment.PaymentStatus.PAID).count(),
                paymentRows.stream().filter(p -> p.getPaymentStatus() == Payment.PaymentStatus.PENDING).count(),
                sumPayments(paymentRows, Payment.PaymentStatus.PAID),
                sumPayments(paymentRows, Payment.PaymentStatus.PENDING),
                notices.findAll().stream().filter(Notice::isActive).count(),
                feedbackRows.isEmpty() ? BigDecimal.ZERO : BigDecimal.valueOf(feedbackRows.stream().mapToInt(Feedback::getRating).average().orElse(0))
        );
    }

    private void validatePaymentRequest(ManagerOperationDtos.PaymentRequest request) {
        if (request == null || request.appointmentId() == null || request.amount() == null
                || request.amount().signum() < 0 || request.paymentStatus() == null) {
            throw new IllegalArgumentException("Appointment, amount and payment status are required.");
        }
        if (request.paymentStatus() == Payment.PaymentStatus.PAID && request.paymentMethod() == null) {
            throw new IllegalArgumentException("A payment method is required for a paid payment.");
        }
    }

    private void applyPaymentState(Payment payment, Appointment appointment,
                                   Payment.PaymentStatus status,
                                   Payment.PaymentMethod method) {
        payment.setPaymentStatus(status);
        payment.setPaymentMethod(status == Payment.PaymentStatus.PAID ? method : null);
        payment.setPaidAt(status == Payment.PaymentStatus.PAID ? Instant.now() : null);
        appointment.setPaymentStatus(status == Payment.PaymentStatus.PAID
                ? Appointment.PaymentStatus.PAID : Appointment.PaymentStatus.PENDING);
        appointment.setPaymentMethod(status == Payment.PaymentStatus.PAID
                ? Appointment.PaymentMethod.valueOf(method.name()) : null);
        appointments.save(appointment);
    }

    private void validateNotice(ManagerOperationDtos.NoticeRequest request) {
        if (request == null || request.title() == null || request.title().isBlank()
                || request.content() == null || request.content().isBlank()) {
            throw new IllegalArgumentException("Notice title and content are required.");
        }
        if (request.title().trim().length() > 200) {
            throw new IllegalArgumentException("Notice title cannot exceed 200 characters.");
        }
        if (request.expiresDate() != null && request.publishedDate() != null
                && request.expiresDate().isBefore(request.publishedDate())) {
            throw new IllegalArgumentException("Notice expiry cannot be before its publication date.");
        }
    }

    private void copyNotice(Notice notice, ManagerOperationDtos.NoticeRequest request) {
        notice.setTitle(request.title().trim());
        notice.setContent(request.content().trim());
        notice.setPublishedAt(atStart(request.publishedDate()));
        notice.setExpiresAt(request.expiresDate() == null ? null : atStart(request.expiresDate().plusDays(1)));
        notice.setActive(request.active());
    }

    private Instant atStart(LocalDate date) {
        return date == null ? Instant.now() : date.atStartOfDay(SRI_LANKA_ZONE).toInstant();
    }

    private Appointment appointment(Long id) {
        return appointments.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Appointment not found."));
    }

    private BigDecimal sumPayments(List<Payment> rows, Payment.PaymentStatus status) {
        return rows.stream().filter(item -> item.getPaymentStatus() == status)
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private ManagerOperationDtos.PaymentResponse paymentResponse(Payment item) {
        return new ManagerOperationDtos.PaymentResponse(item.getId(), item.getAppointmentId(), item.getAmount(),
                item.getPaymentMethod(), item.getPaymentStatus(), item.getPaidAt(), item.getCreatedAt());
    }

    private ManagerOperationDtos.NoticeResponse noticeResponse(Notice item) {
        return new ManagerOperationDtos.NoticeResponse(item.getId(), item.getTitle(), item.getContent(),
                item.getPublishedAt(), item.getExpiresAt(), item.isActive(), item.getCreatedAt());
    }

    private ManagerOperationDtos.FeedbackResponse feedbackResponse(Feedback item) {
        return new ManagerOperationDtos.FeedbackResponse(item.getId(), item.getAppointmentId(), item.getPatientId(),
                item.getRating(), item.getComment(), item.isApproved(), item.isHidden(), item.getCreatedAt());
    }

    private String patientName(Long patientId) {
        return patients.findById(patientId).map(patient -> userName(patient.getUserId()))
                .orElse("Patient #" + patientId);
    }

    private String userName(Long userId) {
        return users.findById(userId).map(user -> decrypt(user.getFullNameEncrypted()))
                .orElse("User #" + userId);
    }

    private String decrypt(String value) {
        try {
            return value == null ? "Unavailable" : crypto.decrypt(value);
        } catch (RuntimeException ignored) {
            return "Unavailable";
        }
    }
}
