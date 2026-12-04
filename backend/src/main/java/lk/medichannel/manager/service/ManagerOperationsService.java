
package lk.medichannel.manager.service;

import jakarta.persistence.EntityNotFoundException;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;
import lk.medichannel.appointment.repository.AppointmentRepository;

import lk.medichannel.crypto.CryptoService;

import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;

import lk.medichannel.manager.dto.ManagerOperationDtos;
import lk.medichannel.manager.entity.Feedback;
import lk.medichannel.manager.entity.Notice;
import lk.medichannel.manager.entity.Payment;
import lk.medichannel.manager.entity.Payment.PaymentMethod;
import lk.medichannel.manager.entity.Payment.PaymentStatus;

import lk.medichannel.manager.repository.FeedbackRepository;
import lk.medichannel.manager.repository.ManagerPaymentRepository;
import lk.medichannel.manager.repository.NoticeRepository;

import lk.medichannel.patient.PatientRepository;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionType;
import lk.medichannel.session.repository.SessionRepository;

import lk.medichannel.time.TimeZoneService;
import lk.medichannel.user.UserRepository;

import org.springframework.data.domain.Sort;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.PageImpl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.*;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.ArrayList;

@Service
public class ManagerOperationsService {

    private final ManagerPaymentRepository payments;
    private final NoticeRepository notices;
    private final FeedbackRepository feedback;
    private final AppointmentRepository appointments;
    private final SessionRepository sessions;
    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;
    private final TimeZoneService timeZones;
    private final DoctorRepository doctorRepository;

    // Constructor Injection
    public ManagerOperationsService(
            ManagerPaymentRepository payments,
            NoticeRepository notices,
            FeedbackRepository feedback,
            AppointmentRepository appointments,
            SessionRepository sessions,
            PatientRepository patients,
            UserRepository users,
            CryptoService crypto,
            TimeZoneService timeZones,
            DoctorRepository doctorRepository
    ) {
        this.payments = payments;
        this.notices = notices;
        this.feedback = feedback;
        this.appointments = appointments;
        this.sessions = sessions;
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
        this.timeZones = timeZones;
        this.doctorRepository = doctorRepository;
    }

    // Payment Management

    public List<ManagerOperationDtos.PaymentResponse> listPayments() {
        return payments.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::paymentResponse)
                .toList();
    }

    public Page<ManagerOperationDtos.PaymentResponse> listPayments(Pageable pageable) {
        return payments.findAll(pageable).map(this::paymentResponse);
    }

    /** Returns the live cash total from all paid CASH payment records. */
    public ManagerOperationDtos.CashBalanceResponse cashBalance() {

        LocalDate today = LocalDate.now(timeZones.businessZone());

        List<Payment> cashPayments = payments.findAll().stream()
                .filter(item -> item.getPaymentStatus() == PaymentStatus.PAID)
                .filter(item -> item.getPaymentMethod() == PaymentMethod.CASH)
                .toList();

        BigDecimal current = cashPayments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal todayTotal = cashPayments.stream()
                .filter(item -> item.getPaidAt() != null
                        && item.getPaidAt()
                        .atZone(timeZones.businessZone())
                        .toLocalDate()
                        .equals(today))
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new ManagerOperationDtos.CashBalanceResponse(
                current,
                todayTotal,
                Instant.now()
        );
    }

    @Transactional
    public ManagerOperationDtos.PaymentResponse createPayment(
            ManagerOperationDtos.PaymentRequest request,
            Long actorId
    ) {

        validatePaymentRequest(request);

        if (payments.findByAppointmentId(request.appointmentId()).isPresent()) {
            throw new IllegalArgumentException(
                    "A payment already exists for this appointment."
            );
        }

        Appointment appointment = appointment(request.appointmentId());

        Payment payment = new Payment();
        payment.setAppointmentId(appointment.getId());
        payment.setAmount(request.amount());
        payment.setRecordedBy(actorId);

        applyPaymentState(
                payment,
                appointment,
                request.paymentStatus(),
                request.paymentMethod()
        );

        return paymentResponse(payments.save(payment));
    }

    @Transactional
    public ManagerOperationDtos.PaymentResponse updatePayment(
            Long id,
            ManagerOperationDtos.PaymentRequest request,
            Long actorId
    ) {

        validatePaymentRequest(request);

        Payment payment = payments.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException("Payment not found.")
                );

        Appointment appointment = appointment(payment.getAppointmentId());

        payment.setAmount(request.amount());
        payment.setRecordedBy(actorId);

        applyPaymentState(
                payment,
                appointment,
                request.paymentStatus(),
                request.paymentMethod()
        );

        return paymentResponse(payments.save(payment));
    }

    // Notice Management

    public List<ManagerOperationDtos.NoticeResponse> listNotices() {
        return notices.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::noticeResponse)
                .toList();
    }

    public Page<ManagerOperationDtos.NoticeResponse> listNotices(Pageable pageable) {
        return notices.findAll(pageable).map(this::noticeResponse);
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
                .orElseThrow(() ->
                        new EntityNotFoundException("Notice not found.")
                );

        copyNotice(notice, request);

        return noticeResponse(notices.save(notice));
    }

    @Transactional
    public void deactivateNotice(Long id) {

        Notice notice = notices.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException("Notice not found.")
                );

        notice.setActive(false);
        notices.save(notice);
    }

    // Feedback Management

    public List<ManagerOperationDtos.FeedbackResponse> listFeedback() {
        return feedback.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::feedbackResponse)
                .toList();
    }

    public Page<ManagerOperationDtos.FeedbackResponse> listFeedback(Pageable pageable) {
        return feedback.findAll(pageable).map(this::feedbackResponse);
    }

    @Transactional
    public ManagerOperationDtos.FeedbackResponse updateFeedback(
            Long id,
            boolean approved,
            boolean hidden
    ) {

        Feedback item = feedback.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException("Feedback not found.")
                );

        item.setApproved(approved);
        item.setHidden(hidden);

        return feedbackResponse(feedback.save(item));
    }

    /** Permanently removes feedback after manager confirmation. */
    @Transactional
    public void deleteFeedback(Long id) {

        if (!feedback.existsById(id)) {
            throw new EntityNotFoundException("Feedback not found.");
        }

        feedback.deleteById(id);
    }

    // Patient Management

    public List<ManagerOperationDtos.PatientOption> listPatients() {
        return patients.findAll(Sort.by("id"))
                .stream()
                .map(patient -> new ManagerOperationDtos.PatientOption(
                        patient.getId(),
                        userName(patient.getUserId()),
                        decrypt(patient.getPhoneEncrypted())
                ))
                .toList();
    }

    public Page<ManagerOperationDtos.PatientOption> listPatients(Pageable pageable) {
        return patients.findAll(pageable)
                .map(patient -> new ManagerOperationDtos.PatientOption(
                        patient.getId(),
                        userName(patient.getUserId()),
                        decrypt(patient.getPhoneEncrypted())
                ));
    }

    // Appointment Management

    public List<ManagerOperationDtos.AppointmentRow> appointments(LocalDate date) {

        return sessions.findBySessionDate(date).stream()
                .flatMap(session ->
                        appointments.findBySessionIdOrderByAppointmentNumberAsc(
                                        session.getId()
                                ).stream()
                                .map(item -> new ManagerOperationDtos.AppointmentRow(
                                        item.getId(),
                                        item.getSessionId(),
                                        item.getPatientId(),
                                        patientName(item.getPatientId()),
                                        session.getDoctorId(),
                                        item.getAppointmentNumber(),
                                        session.getSessionDate(),
                                        session.getStartTime(),
                                        item.getAppointmentStatus().name()
                                ))
                )
                .toList();
    }

    public Page<ManagerOperationDtos.AppointmentRow> appointments(
            LocalDate date,
            Pageable pageable
    ) {

        List<ManagerOperationDtos.AppointmentRow> rows = appointments(date);

        int start = Math.min((int) pageable.getOffset(), rows.size());
        int end = Math.min(start + pageable.getPageSize(), rows.size());

        return new PageImpl<>(
                rows.subList(start, end),
                pageable,
                rows.size()
        );
    }

    // Manager Reports

    /**
     * Builds the Manager report from persisted appointments, sessions,
     * payments, notices, and feedback.
     */
    public ManagerOperationDtos.ReportSummary report(
            LocalDate fromDate,
            LocalDate toDate,
            Long doctorId,
            AppointmentStatus appointmentStatus,
            PaymentMethod paymentMethod,
            PaymentStatus paymentStatus,
            SessionType sessionType
    ) {

        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new IllegalArgumentException(
                    "The report start date cannot be after the end date."
            );
        }

        Set<Long> filteredSessionIds = new HashSet<>();

        sessions.findAll().stream()
                .filter(session ->
                        inRange(session.getSessionDate(), fromDate, toDate))
                .filter(session ->
                        doctorId == null || doctorId.equals(session.getDoctorId()))
                .filter(session ->
                        sessionType == null || sessionType == session.getSessionType())
                .map(Session::getId)
                .forEach(filteredSessionIds::add);

        List<Appointment> appointmentRows = appointments.findAll().stream()
                .filter(appointment ->
                        filteredSessionIds.contains(appointment.getSessionId()))
                .filter(appointment ->
                        appointmentStatus == null
                                || appointmentStatus == appointment.getAppointmentStatus())
                .toList();

        Set<Long> filteredAppointmentIds = appointmentRows.stream()
                .map(Appointment::getId)
                .collect(java.util.stream.Collectors.toSet());

        List<Payment> paymentRows = payments.findAll().stream()
                .filter(payment ->
                        filteredAppointmentIds.contains(payment.getAppointmentId()))
                .filter(payment ->
                        paymentStatus == null || paymentStatus == payment.getPaymentStatus())
                .filter(payment ->
                        paymentMethod == null || paymentMethod == payment.getPaymentMethod())
                .toList();

        List<Feedback> feedbackRows = feedback.findAll().stream()
                .filter(item ->
                        filteredAppointmentIds.contains(item.getAppointmentId()))
                .filter(item -> item.isApproved() && !item.isHidden())
                .toList();

        Map<Long, Session> sessionMap = sessionById(sessions.findAll());

        List<ManagerOperationDtos.DailyReportRow> appointmentsByDay =
                appointmentRows.stream()
                        .collect(java.util.stream.Collectors.groupingBy(
                                appointment ->
                                        sessionMap.get(appointment.getSessionId()).getSessionDate(),
                                java.util.TreeMap::new,
                                java.util.stream.Collectors.counting()
                        ))
                        .entrySet()
                        .stream()
                        .map(entry ->
                                new ManagerOperationDtos.DailyReportRow(
                                        entry.getKey(),
                                        entry.getValue()
                                ))
                        .toList();

        long physicalAppointments = appointmentRows.stream()
                .filter(item ->
                        sessionMap.get(item.getSessionId()) != null
                                && sessionMap.get(item.getSessionId()).getSessionType()
                                == SessionType.PHYSICAL)
                .count();

        long onlineAppointments = appointmentRows.size() - physicalAppointments;

        BigDecimal noShowPercentage = appointmentRows.isEmpty()
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(
                countAppointments(appointmentRows, AppointmentStatus.NO_SHOW)
                        * 100.0 / appointmentRows.size()
        ).setScale(2, java.math.RoundingMode.HALF_UP);

        List<ManagerOperationDtos.DoctorReportRow> doctorReports =
                buildDoctorReports(appointmentRows, sessionMap, feedbackRows);

        return new ManagerOperationDtos.ReportSummary(
                appointmentRows.size(),
                countAppointments(appointmentRows, AppointmentStatus.COMPLETED),
                countAppointments(appointmentRows, AppointmentStatus.CANCELLED),
                countAppointments(appointmentRows, AppointmentStatus.NO_SHOW),
                countPayments(paymentRows, PaymentStatus.PAID),
                countPayments(paymentRows, PaymentStatus.PENDING),
                sumPayments(paymentRows, PaymentStatus.PAID),
                sumPayments(paymentRows, PaymentStatus.PENDING),
                countPaymentsByMethod(paymentRows, PaymentMethod.CASH),
                countPaymentsByMethod(paymentRows, PaymentMethod.CARD),
                sumPaymentsByMethod(paymentRows, PaymentMethod.CASH),
                sumPaymentsByMethod(paymentRows, PaymentMethod.CARD),
                notices.findAll().stream()
                        .filter(Notice::isActive)
                        .filter(notice ->
                                noticeInRange(notice, fromDate, toDate))
                        .count(),
                feedbackRows.isEmpty()
                        ? BigDecimal.ZERO
                        : BigDecimal.valueOf(
                        feedbackRows.stream()
                                .mapToInt(Feedback::getRating)
                                .average()
                                .orElse(0)
                ),
                fromDate,
                toDate,
                doctorId,
                appointmentStatus == null ? null : appointmentStatus.name(),
                paymentMethod == null ? null : paymentMethod.name(),
                paymentStatus == null ? null : paymentStatus.name(),
                sessionType == null ? null : sessionType.name(),
                cashBalance().currentCashBalance(),
                appointmentsByDay,
                physicalAppointments,
                onlineAppointments,
                noShowPercentage,
                doctorReports
        );
    }

    // Helper Methods

    private Map<Long, Session> sessionById(List<Session> source) {
        return source.stream()
                .collect(java.util.stream.Collectors.toMap(
                        Session::getId,
                        item -> item
                ));
    }

    private List<ManagerOperationDtos.DoctorReportRow> buildDoctorReports(
            List<Appointment> rows,
            Map<Long, Session> sessionMap,
            List<Feedback> feedbackRows
    ) {

        Map<Long, List<Appointment>> byDoctor = rows.stream()
                .filter(item ->
                        sessionMap.get(item.getSessionId()) != null)
                .collect(java.util.stream.Collectors.groupingBy(
                        item -> sessionMap.get(item.getSessionId()).getDoctorId(),
                        LinkedHashMap::new,
                        java.util.stream.Collectors.toList()
                ));

        Map<Long, List<Integer>> ratingsByDoctor = new java.util.HashMap<>();

        feedbackRows.forEach(item -> {

            Appointment appointment =
                    appointments.findById(item.getAppointmentId()).orElse(null);

            if (appointment != null
                    && sessionMap.get(appointment.getSessionId()) != null) {

                ratingsByDoctor.computeIfAbsent(
                        sessionMap.get(appointment.getSessionId()).getDoctorId(),
                        key -> new ArrayList<>()
                ).add(item.getRating());
            }
        });

        return byDoctor.entrySet().stream()
                .map(entry -> {

                    Long doctorId = entry.getKey();
                    List<Appointment> doctorRows = entry.getValue();

                    List<Integer> ratings =
                            ratingsByDoctor.getOrDefault(doctorId, List.of());

                    BigDecimal average = ratings.isEmpty()
                            ? BigDecimal.ZERO
                            : BigDecimal.valueOf(
                            ratings.stream()
                                    .mapToInt(Integer::intValue)
                                    .average()
                                    .orElse(0)
                    ).setScale(2, java.math.RoundingMode.HALF_UP);

                    String doctorName = doctorRepository.findById(doctorId)
                            .map(Doctor::getUserId)
                            .map(this::userName)
                            .orElse("Doctor #" + doctorId);

                    return new ManagerOperationDtos.DoctorReportRow(
                            doctorId,
                            doctorName,
                            doctorRows.size(),
                            countAppointments(doctorRows, AppointmentStatus.COMPLETED),
                            countAppointments(doctorRows, AppointmentStatus.NO_SHOW),
                            average
                    );
                })
                .sorted(java.util.Comparator
                        .comparingLong(ManagerOperationDtos.DoctorReportRow::appointments)
                        .reversed())
                .toList();
    }

    private long countAppointments(
            List<Appointment> rows,
            AppointmentStatus status
    ) {
        return rows.stream()
                .filter(item -> item.getAppointmentStatus() == status)
                .count();
    }

    private long countPayments(
            List<Payment> rows,
            PaymentStatus status
    ) {
        return rows.stream()
                .filter(item -> item.getPaymentStatus() == status)
                .count();
    }

    private long countPaymentsByMethod(
            List<Payment> rows,
            PaymentMethod method
    ) {
        return rows.stream()
                .filter(item -> item.getPaymentMethod() == method)
                .count();
    }

    private BigDecimal sumPaymentsByMethod(
            List<Payment> rows,
            PaymentMethod method
    ) {
        return rows.stream()
                .filter(item -> item.getPaymentMethod() == method)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private boolean inRange(
            LocalDate value,
            LocalDate fromDate,
            LocalDate toDate
    ) {
        return value != null
                && (fromDate == null || !value.isBefore(fromDate))
                && (toDate == null || !value.isAfter(toDate));
    }

    private boolean noticeInRange(
            Notice notice,
            LocalDate fromDate,
            LocalDate toDate
    ) {

        if (fromDate == null && toDate == null) {
            return true;
        }

        Instant timestamp = notice.getPublishedAt() != null
                ? notice.getPublishedAt()
                : notice.getCreatedAt();

        return timestamp != null
                && inRange(
                timestamp.atZone(timeZones.businessZone()).toLocalDate(),
                fromDate,
                toDate
        );
    }

    private void validatePaymentRequest(
            ManagerOperationDtos.PaymentRequest request
    ) {

        if (request == null
                || request.appointmentId() == null
                || request.amount() == null
                || request.amount().signum() < 0
                || request.paymentStatus() == null) {

            throw new IllegalArgumentException(
                    "Appointment, amount and payment status are required."
            );
        }

        if (request.paymentStatus() == Payment.PaymentStatus.PAID
                && request.paymentMethod() == null) {

            throw new IllegalArgumentException(
                    "A payment method is required for a paid payment."
            );
        }
    }

    private void applyPaymentState(
            Payment payment,
            Appointment appointment,
            Payment.PaymentStatus status,
            Payment.PaymentMethod method
    ) {

        payment.setPaymentStatus(status);

        payment.setPaymentMethod(
                status == Payment.PaymentStatus.PAID ? method : null
        );

        payment.setPaidAt(
                status == Payment.PaymentStatus.PAID ? Instant.now() : null
        );

        appointment.setPaymentStatus(
                status == Payment.PaymentStatus.PAID
                        ? Appointment.PaymentStatus.PAID
                        : Appointment.PaymentStatus.PENDING
        );

        appointment.setPaymentMethod(
                status == Payment.PaymentStatus.PAID
                        ? Appointment.PaymentMethod.valueOf(method.name())
                        : null
        );

        appointments.save(appointment);
    }

    private void validateNotice(
            ManagerOperationDtos.NoticeRequest request
    ) {

        if (request == null
                || request.title() == null
                || request.title().isBlank()
                || request.content() == null
                || request.content().isBlank()) {

            throw new IllegalArgumentException(
                    "Notice title and content are required."
            );
        }

        if (request.title().trim().length() > 200) {
            throw new IllegalArgumentException(
                    "Notice title cannot exceed 200 characters."
            );
        }

        if (request.expiresDate() != null
                && request.publishedDate() != null
                && request.expiresDate().isBefore(request.publishedDate())) {

            throw new IllegalArgumentException(
                    "Notice expiry cannot be before its publication date."
            );
        }
    }

    private void copyNotice(
            Notice notice,
            ManagerOperationDtos.NoticeRequest request
    ) {

        notice.setTitle(request.title().trim());
        notice.setContent(request.content().trim());
        notice.setPublishedAt(atStart(request.publishedDate()));

        notice.setExpiresAt(
                request.expiresDate() == null
                        ? null
                        : atStart(request.expiresDate().plusDays(1))
        );

        notice.setActive(request.active());
    }

    private Instant atStart(LocalDate date) {
        return date == null
                ? Instant.now()
                : date.atStartOfDay(timeZones.businessZone()).toInstant();
    }

    private Appointment appointment(Long id) {
        return appointments.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException("Appointment not found.")
                );
    }

    private BigDecimal sumPayments(
            List<Payment> rows,
            Payment.PaymentStatus status
    ) {
        return rows.stream()
                .filter(item -> item.getPaymentStatus() == status)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private ManagerOperationDtos.PaymentResponse paymentResponse(Payment item) {
        return new ManagerOperationDtos.PaymentResponse(
                item.getId(),
                item.getAppointmentId(),
                item.getAmount(),
                item.getPaymentMethod(),
                item.getPaymentStatus(),
                item.getPaidAt(),
                item.getCreatedAt()
        );
    }

    private ManagerOperationDtos.NoticeResponse noticeResponse(Notice item) {
        return new ManagerOperationDtos.NoticeResponse(
                item.getId(),
                item.getTitle(),
                item.getContent(),
                item.getPublishedAt(),
                item.getExpiresAt(),
                item.isActive(),
                item.getCreatedAt()
        );
    }

    private ManagerOperationDtos.FeedbackResponse feedbackResponse(Feedback item) {
        return new ManagerOperationDtos.FeedbackResponse(
                item.getId(),
                item.getAppointmentId(),
                item.getPatientId(),
                item.getRating(),
                item.getComment(),
                item.isApproved(),
                item.isHidden(),
                item.getCreatedAt()
        );
    }

    private String patientName(Long patientId) {
        return patients.findById(patientId)
                .map(patient -> userName(patient.getUserId()))
                .orElse("Patient #" + patientId);
    }

    private String userName(Long userId) {
        return users.findById(userId)
                .map(user -> decrypt(user.getFullNameEncrypted()))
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
