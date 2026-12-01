
package lk.medichannel.appointment.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;

import lk.medichannel.appointment.dto.AppointmentRequest;
import lk.medichannel.appointment.dto.AppointmentResponse;
import lk.medichannel.appointment.dto.AppointmentStatusUpdateRequest;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;

import lk.medichannel.crypto.CryptoService;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.exception.DuplicateResourceException;
import lk.medichannel.exception.DoctorNotFoundException;
import lk.medichannel.exception.ResourceNotFoundException;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionStatus;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.time.TimeZoneService;
import lk.medichannel.user.UserRole;
import lk.medichannel.notification.NotificationService;

import org.springframework.stereotype.Service;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AppointmentService {

    private static final List<Appointment.AppointmentStatus> ACTIVE_STATUSES =
            List.of(
                    Appointment.AppointmentStatus.BOOKED,
                    Appointment.AppointmentStatus.ARRIVED,
                    Appointment.AppointmentStatus.IN_CONSULTATION
            );

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final PatientRepository patientRepository;
    private final CryptoService cryptoService;
    private final DoctorRepository doctorRepository;
    private final TimeZoneService timeZones;
    private final NotificationService notificationService;

    @PersistenceContext
    private EntityManager entityManager;

    public AppointmentService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            PatientRepository patientRepository,
            CryptoService cryptoService,
            DoctorRepository doctorRepository,
            TimeZoneService timeZones,
            NotificationService notificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.patientRepository = patientRepository;
        this.cryptoService = cryptoService;
        this.doctorRepository = doctorRepository;
        this.timeZones = timeZones;
        this.notificationService = notificationService;
    }

    // ---------------------------------------------------------
    // 1. CREATE APPOINTMENT
    // ---------------------------------------------------------

    @Transactional
    public AppointmentResponse createAppointment(
            AppointmentRequest request,
            CurrentUser actor) {

        return createAppointment(request, actor, false);
    }

    /**
     * Creates a historical appointment only for the local API fixture endpoint.
     */
    @Transactional
    public AppointmentResponse createHistoricalFixture(
            AppointmentRequest request,
            CurrentUser actor) {

        requireRole(actor, UserRole.MANAGER, UserRole.ADMIN);

        return createAppointment(request, actor, true);
    }

    private AppointmentResponse createAppointment(
            AppointmentRequest request,
            CurrentUser actor,
            boolean allowHistorical) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Appointment request cannot be empty"
            );
        }

        requireRole(
                actor,
                UserRole.CUSTOMER,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        // Validate patient
        if (!patientRepository.existsById(request.getPatientId())) {
            throw new ResourceNotFoundException(
                    "Patient not found with ID: " + request.getPatientId()
            );
        }

        // Lock session to prevent concurrent booking number allocation
        Session session = entityManager.find(
                Session.class,
                request.getSessionId(),
                LockModeType.PESSIMISTIC_WRITE
        );

        if (session == null) {
            throw new ResourceNotFoundException(
                    "Session not found with ID: " + request.getSessionId()
            );
        }

        if (session.getStatus() != SessionStatus.OPEN) {
            throw new IllegalStateException(
                    "Appointments can only be booked for OPEN sessions"
            );
        }

        if (actor.role() == UserRole.CUSTOMER) {
            assertOwnPatient(request.getPatientId(), actor);
        }

        if (!allowHistorical) {
            enforceBookingCutoff(session);
        }

        // Prevent duplicate active appointments
        boolean alreadyBooked =
                appointmentRepository
                        .existsBySessionIdAndPatientIdAndAppointmentStatusIn(
                                session.getId(),
                                request.getPatientId(),
                                ACTIVE_STATUSES
                        );

        if (alreadyBooked) {
            throw new DuplicateResourceException(
                    "This patient already has an active appointment "
                            + "for this session"
            );
        }

        // Allocate appointment number
        int appointmentNumber = session.getNextAppointmentNumber();

        if (appointmentNumber > session.getMaxPatients()) {
            throw new IllegalStateException(
                    "This session is fully booked"
            );
        }

        // Calculate estimated consultation time
        Instant estimatedAt = calculateEstimatedTime(
                session,
                appointmentNumber
        );

        // Encrypt visit reason
        String encryptedReason =
                cryptoService.encrypt(request.getReasonForVisit().trim());

        // Create appointment
        Appointment appointment = new Appointment();

        appointment.setSessionId(session.getId());
        appointment.setPatientId(request.getPatientId());
        appointment.setAppointmentNumber(appointmentNumber);
        appointment.setReasonForVisitCiphertext(encryptedReason);

        appointment.setAppointmentStatus(
                Appointment.AppointmentStatus.BOOKED
        );

        appointment.setPaymentStatus(
                Appointment.PaymentStatus.PENDING
        );

        appointment.setPaymentMethod(null);
        appointment.setEstimatedAt(estimatedAt);

        // Increment session counter
        session.setNextAppointmentNumber(appointmentNumber + 1);

        sessionRepository.save(session);

        Appointment savedAppointment =
                appointmentRepository.saveAndFlush(appointment);

        // Refresh database-generated values
        entityManager.refresh(savedAppointment);

        // Send appointment booking notification
        sendAppointmentNotification(
                savedAppointment,
                "Appointment Booked",
                "Your appointment has been successfully booked. "
                        + "Appointment Number: "
                        + savedAppointment.getAppointmentNumber(),
                "APPOINTMENT_BOOKED"
        );

        return convertToResponse(savedAppointment);
    }

    // ---------------------------------------------------------
    // 2. CALCULATE ESTIMATED CONSULTATION TIME
    // ---------------------------------------------------------

    private Instant calculateEstimatedTime(
            Session session,
            int appointmentNumber
    ) {

        LocalDateTime sessionStart = session.getSessionDate()
                .atTime(session.getStartTime());

        int waitingMinutes =
                session.getDelayMinutes()
                        + ((appointmentNumber - 1)
                        * session.getMinutesPerPatient());

        LocalDateTime estimatedDateTime =
                sessionStart.plusMinutes(waitingMinutes);

        return estimatedDateTime
                .atZone(timeZones.businessZone())
                .toInstant();
    }

    // ---------------------------------------------------------
    // 3. GET APPOINTMENT BY ID
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public AppointmentResponse getAppointmentById(
            Long id,
            CurrentUser actor) {

        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment not found with ID: " + id
                ));

        assertAppointmentAccess(appointment, actor);

        return convertToResponse(appointment);
    }

    // ---------------------------------------------------------
    // 4. GET ALL APPOINTMENTS
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAllAppointments(
            CurrentUser actor) {

        requireRole(
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        List<Appointment> source = appointmentRepository.findAll();

        if (actor.role() == UserRole.DOCTOR) {

            Doctor doctor = doctorRepository.findByUserId(actor.id())
                    .orElseThrow(() ->
                            new AccessDeniedException(
                                    "Doctor profile not found."
                            ));

            Set<Long> ownSessionIds = sessionRepository
                    .findByDoctorId(doctor.getId())
                    .stream()
                    .map(Session::getId)
                    .collect(Collectors.toSet());

            source = source.stream()
                    .filter(appointment ->
                            ownSessionIds.contains(appointment.getSessionId()))
                    .toList();
        }

        return source
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // ---------------------------------------------------------
    // 5. GET APPOINTMENTS BY SESSION
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getAppointmentsBySession(
            Long sessionId,
            CurrentUser actor
    ) {

        if (!sessionRepository.existsById(sessionId)) {
            throw new ResourceNotFoundException(
                    "Session not found with ID: " + sessionId
            );
        }

        requireRole(
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Session not found with ID: " + sessionId
                ));

        assertSessionAccess(session, actor);

        return appointmentRepository.findBySessionId(sessionId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // ---------------------------------------------------------
    // 6. GET PATIENT APPOINTMENT HISTORY
    // ---------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getPatientAppointmentHistory(
            Long patientId,
            CurrentUser actor
    ) {

        requireRole(
                actor,
                UserRole.CUSTOMER,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        if (!patientRepository.existsById(patientId)) {
            throw new ResourceNotFoundException(
                    "Patient not found with ID: " + patientId
            );
        }

        if (actor.role() == UserRole.CUSTOMER) {
            assertOwnPatient(patientId, actor);
        } else {
            requireRole(actor, UserRole.MANAGER, UserRole.ADMIN);
        }

        return appointmentRepository
                .findByPatientIdOrderByBookedAtDesc(patientId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> getMyAppointmentHistory(
            CurrentUser actor) {

        requireRole(actor, UserRole.CUSTOMER);

        Long patientId = patientRepository.findByUserId(actor.id())
                .map(patient -> patient.getId())
                .orElseThrow(() -> new AccessDeniedException(
                        "The authenticated account has no patient profile."
                ));

        return appointmentRepository
                .findByPatientIdOrderByBookedAtDesc(patientId)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // ---------------------------------------------------------
    // 7. CANCEL APPOINTMENT
    // ---------------------------------------------------------

    @Transactional
    public AppointmentResponse cancelAppointment(
            Long id,
            CurrentUser actor) {

        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment not found with ID: " + id
                ));

        assertAppointmentAccess(appointment, actor);

        if (appointment.getAppointmentStatus()
                != Appointment.AppointmentStatus.BOOKED) {

            throw new IllegalStateException(
                    "Only BOOKED appointments can be cancelled"
            );
        }

        if (appointment.getPaymentStatus()
                != Appointment.PaymentStatus.PENDING) {

            throw new IllegalStateException(
                    "Paid appointments require staff cancellation/refund handling."
            );
        }

        Session session = sessionRepository.findById(
                appointment.getSessionId()
        ).orElseThrow(() -> new ResourceNotFoundException(
                "Session not found for appointment."
        ));

        Instant cancellationDeadline = sessionStart(session)
                .minus(Duration.ofHours(3));

        if (!Instant.now().isBefore(cancellationDeadline)) {
            throw new IllegalStateException(
                    "Unpaid appointments can only be cancelled "
                            + "at least three hours before the session."
            );
        }

        appointment.setAppointmentStatus(
                Appointment.AppointmentStatus.CANCELLED
        );

        appointment.setCancelledAt(Instant.now());

        Appointment updatedAppointment =
                appointmentRepository.saveAndFlush(appointment);

        // Send cancellation notification
        sendAppointmentNotification(
                updatedAppointment,
                "Appointment Cancelled",
                "Your appointment has been cancelled. "
                        + "Appointment Number: "
                        + updatedAppointment.getAppointmentNumber(),
                "APPOINTMENT_CANCELLED"
        );

        return convertToResponse(updatedAppointment);
    }

    // ---------------------------------------------------------
    // 8. UPDATE APPOINTMENT STATUS
    // ---------------------------------------------------------

    @Transactional
    public AppointmentResponse updateAppointmentStatus(
            Long id,
            AppointmentStatusUpdateRequest request,
            CurrentUser actor
    ) {

        if (request == null || request.getAppointmentStatus() == null) {
            throw new IllegalArgumentException(
                    "Appointment status is required"
            );
        }

        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment not found with ID: " + id
                ));

        assertAppointmentAccess(appointment, actor);

        Appointment.AppointmentStatus currentStatus =
                appointment.getAppointmentStatus();

        Appointment.AppointmentStatus newStatus =
                request.getAppointmentStatus();

        Session session = sessionRepository.findById(
                appointment.getSessionId()
        ).orElseThrow(() -> new ResourceNotFoundException(
                "Session not found for appointment."
        ));

        // Validate session lifecycle
        if (session.getStatus() == SessionStatus.COMPLETED
                || session.getStatus() == SessionStatus.CANCELLED) {

            throw new IllegalStateException(
                    "Appointments cannot change after the session is closed."
            );
        }

        if (newStatus == Appointment.AppointmentStatus.IN_CONSULTATION
                && session.getStatus() != SessionStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "The session must be in progress before consultation starts."
            );
        }

        if (!isValidStatusTransition(
                currentStatus,
                newStatus,
                session.getSessionType())) {

            throw new IllegalStateException(
                    "Invalid appointment status transition: "
                            + currentStatus + " -> " + newStatus
            );
        }

        appointment.setAppointmentStatus(newStatus);

        if (newStatus == Appointment.AppointmentStatus.ARRIVED) {
            appointment.setArrivedAt(Instant.now());
        }

        Appointment updatedAppointment =
                appointmentRepository.saveAndFlush(appointment);

        // Consultation start is a distinct patient event.
        if (newStatus == Appointment.AppointmentStatus.IN_CONSULTATION) {

            sendAppointmentNotification(
                    updatedAppointment,
                    "Consultation started",
                    "Your doctor has started your consultation. "
                            + "You may now enter the secure consultation room.",
                    "CONSULTATION_STARTED"
            );

        } else {

            sendAppointmentNotification(
                    updatedAppointment,
                    "Appointment Status Updated",
                    "Your appointment status has changed to: "
                            + updatedAppointment.getAppointmentStatus()
                            + ". Appointment Number: "
                            + updatedAppointment.getAppointmentNumber(),
                    "APPOINTMENT_STATUS_CHANGED"
            );
        }

        return convertToResponse(updatedAppointment);
    }

    // ---------------------------------------------------------
    // 9. VALIDATE STATUS TRANSITIONS
    // ---------------------------------------------------------

    private boolean isValidStatusTransition(
            Appointment.AppointmentStatus currentStatus,
            Appointment.AppointmentStatus newStatus,
            Session.SessionType sessionType
    ) {

        if (currentStatus == newStatus) {
            return false;
        }

        return switch (currentStatus) {

            case BOOKED ->
                    newStatus == Appointment.AppointmentStatus.ARRIVED
                            || newStatus == Appointment.AppointmentStatus.NO_SHOW
                            // Online patients do not have a physical arrival step.
                            || (sessionType == Session.SessionType.ONLINE
                            && newStatus == Appointment.AppointmentStatus.IN_CONSULTATION);

            case ARRIVED ->
                    newStatus == Appointment.AppointmentStatus.IN_CONSULTATION
                            || newStatus == Appointment.AppointmentStatus.NO_SHOW;

            case IN_CONSULTATION ->
                    newStatus == Appointment.AppointmentStatus.COMPLETED;

            case COMPLETED, CANCELLED, NO_SHOW -> false;
        };
    }

    // ---------------------------------------------------------
    // 10. CONVERT ENTITY TO RESPONSE DTO
    // ---------------------------------------------------------

    private AppointmentResponse convertToResponse(
            Appointment appointment
    ) {

        return new AppointmentResponse(
                appointment.getId(),
                appointment.getSessionId(),
                appointment.getPatientId(),
                appointment.getAppointmentNumber(),
                appointment.getAppointmentStatus(),
                appointment.getPaymentStatus(),
                appointment.getPaymentMethod(),
                appointment.getBookedAt(),
                appointment.getArrivedAt(),
                appointment.getCancelledAt(),
                appointment.getEstimatedAt()
        );
    }

    // ---------------------------------------------------------
    // 11. SEND APPOINTMENT NOTIFICATION
    // ---------------------------------------------------------

    private void sendAppointmentNotification(
            Appointment appointment,
            String title,
            String message,
            String notificationType
    ) {

        Long userId = patientRepository
                .findById(appointment.getPatientId())
                .map(patient -> patient.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Patient not found with ID: "
                                + appointment.getPatientId()
                ));

        notificationService.notifyUser(
                userId,
                notificationType,
                title,
                message,
                "APPOINTMENT",
                appointment.getId()
        );
    }

    // ---------------------------------------------------------
    // 12. BOOKING CUTOFF VALIDATION
    // ---------------------------------------------------------

    private void enforceBookingCutoff(Session session) {

        Duration cutoff = session.getSessionType()
                == Session.SessionType.PHYSICAL
                ? Duration.ofHours(1)
                : Duration.ofMinutes(30);

        if (!Instant.now().isBefore(sessionStart(session).minus(cutoff))) {
            throw new IllegalStateException(
                    "Booking is closed for this session."
            );
        }
    }

    private Instant sessionStart(Session session) {

        return session.getSessionDate()
                .atTime(session.getStartTime())
                .atZone(timeZones.businessZone())
                .toInstant();
    }

    // ---------------------------------------------------------
    // 13. ROLE VALIDATION
    // ---------------------------------------------------------

    private void requireRole(CurrentUser actor, UserRole... roles) {

        if (actor == null) {
            throw new AccessDeniedException(
                    "Authenticated user is required."
            );
        }

        for (UserRole role : roles) {
            if (actor.role() == role) {
                return;
            }
        }

        throw new AccessDeniedException(
                "You are not allowed to perform this appointment operation."
        );
    }

    // ---------------------------------------------------------
    // 14. PATIENT OWNERSHIP VALIDATION
    // ---------------------------------------------------------

    private void assertOwnPatient(Long patientId, CurrentUser actor) {

        Long ownPatientId = patientRepository.findByUserId(actor.id())
                .map(patient -> patient.getId())
                .orElseThrow(() -> new AccessDeniedException(
                        "The authenticated account has no patient profile."
                ));

        if (!ownPatientId.equals(patientId)) {
            throw new AccessDeniedException(
                    "You are not allowed to access another patient's appointment."
            );
        }
    }

    // ---------------------------------------------------------
    // 15. APPOINTMENT ACCESS VALIDATION
    // ---------------------------------------------------------

    private void assertAppointmentAccess(
            Appointment appointment,
            CurrentUser actor) {

        if (actor == null) {
            throw new AccessDeniedException(
                    "Authenticated user is required."
            );
        }

        if (actor.role() == UserRole.CUSTOMER) {
            assertOwnPatient(appointment.getPatientId(), actor);
            return;
        }

        if (actor.role() == UserRole.MANAGER
                || actor.role() == UserRole.ADMIN) {
            return;
        }

        if (actor.role() == UserRole.DOCTOR) {

            Session session = sessionRepository.findById(
                    appointment.getSessionId()
            ).orElseThrow(() -> new ResourceNotFoundException(
                    "Session not found for appointment."
            ));

            assertSessionAccess(session, actor);
            return;
        }

        throw new AccessDeniedException(
                "You are not allowed to access this appointment."
        );
    }

    // ---------------------------------------------------------
    // 16. SESSION ACCESS VALIDATION
    // ---------------------------------------------------------

    private void assertSessionAccess(Session session, CurrentUser actor) {

        if (actor.role() == UserRole.MANAGER
                || actor.role() == UserRole.ADMIN) {
            return;
        }

        if (actor.role() == UserRole.DOCTOR) {

            Doctor doctor = doctorRepository.findById(session.getDoctorId())
                    .orElseThrow(() -> new DoctorNotFoundException(
                            session.getDoctorId()
                    ));

            if (actor.id().equals(doctor.getUserId())) {
                return;
            }
        }

        throw new AccessDeniedException(
                "You are not allowed to access this session."
        );
    }
}
