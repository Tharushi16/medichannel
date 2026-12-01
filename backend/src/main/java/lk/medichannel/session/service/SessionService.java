
package lk.medichannel.session.service;

import jakarta.servlet.http.HttpServletRequest;
import lk.medichannel.audit.AuditService;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.room.entity.Room;
import lk.medichannel.room.repository.RoomRepository;
import lk.medichannel.session.dto.SessionRequest;
import lk.medichannel.session.dto.SessionResponse;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.user.UserRole;
import lk.medichannel.time.TimeZoneService;
import lk.medichannel.websocket.dto.QueueUpdateMessage;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Instant;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Comparator;
import java.util.stream.Collectors;

@Service
@Transactional
public class SessionService {

    private final SessionRepository sessionRepository;
    private final DoctorRepository doctorRepository;
    private final RoomRepository roomRepository;
    private final AppointmentRepository appointmentRepository;
    private final SimpMessagingTemplate messaging;
    private final TimeZoneService timeZones;
    private final PatientRepository patientRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    public SessionService(
            SessionRepository sessionRepository,
            DoctorRepository doctorRepository,
            RoomRepository roomRepository,
            AppointmentRepository appointmentRepository,
            SimpMessagingTemplate messaging,
            TimeZoneService timeZones,
            PatientRepository patientRepository,
            NotificationService notificationService,
            AuditService auditService) {

        this.sessionRepository = sessionRepository;
        this.doctorRepository = doctorRepository;
        this.roomRepository = roomRepository;
        this.appointmentRepository = appointmentRepository;
        this.messaging = messaging;
        this.timeZones = timeZones;
        this.patientRepository = patientRepository;
        this.notificationService = notificationService;
        this.auditService = auditService;
    }

    // Convert Session Entity into SessionResponse DTO
    private SessionResponse convertToResponse(Session session) {

        SessionResponse response = new SessionResponse();

        response.setId(session.getId());
        response.setDoctorId(session.getDoctorId());
        response.setRoomId(session.getRoomId());
        response.setSessionDate(session.getSessionDate());
        response.setStartTime(session.getStartTime());
        response.setEndTime(session.getEndTime());
        response.setStartAt(LocalDateTime.of(session.getSessionDate(), session.getStartTime())
                .atZone(timeZones.businessZone()).toInstant());
        response.setEndAt(LocalDateTime.of(session.getSessionDate(), session.getEndTime())
                .atZone(timeZones.businessZone()).toInstant());
        response.setSessionType(session.getSessionType());
        response.setMaxPatients(session.getMaxPatients());
        response.setMinutesPerPatient(session.getMinutesPerPatient());
        response.setDelayMinutes(session.getDelayMinutes());
        response.setConsultationFee(session.getConsultationFee());
        response.setStatus(session.getStatus());
        response.setTimeZone(timeZones.businessZone().getId());
        response.setNextAppointmentNumber(
                session.getNextAppointmentNumber());
        response.setNowServingNumber(session.getNowServingNumber());
        response.setCreatedAt(session.getCreatedAt());
        response.setUpdatedAt(session.getUpdatedAt());

        return response;
    }

    // Convert SessionRequest DTO into Session Entity
    private Session convertToEntity(SessionRequest request) {

        Session session = new Session();

        session.setDoctorId(request.getDoctorId());
        session.setRoomId(request.getRoomId());
        session.setSessionDate(request.getSessionDate());
        session.setStartTime(request.getStartTime());
        session.setEndTime(request.getEndTime());
        session.setSessionType(request.getSessionType());
        session.setMaxPatients(request.getMaxPatients());
        session.setMinutesPerPatient(request.getMinutesPerPatient());
        session.setConsultationFee(request.getConsultationFee());

        return session;
    }

    // 1. Retrieve all sessions
    @Transactional(readOnly = true)
    public List<SessionResponse> getAllSessions() {

        return sessionRepository.findAll()
                .stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    /** Returns only bookable public slots for combined doctor/session search. */
    @Transactional(readOnly = true)
    public List<SessionResponse> getPublicAvailableSessions(LocalDate date, Session.SessionType type) {
        LocalDate firstDate = date == null ? LocalDate.now(timeZones.businessZone()) : date;
        return sessionRepository.findAll().stream()
                .filter(session -> date == null
                        ? !session.getSessionDate().isBefore(firstDate)
                        : session.getSessionDate().equals(date))
                .filter(session -> type == null || session.getSessionType() == type)
                .filter(session -> session.getStatus() == Session.SessionStatus.SCHEDULED
                        || session.getStatus() == Session.SessionStatus.OPEN
                        || session.getStatus() == Session.SessionStatus.IN_PROGRESS)
                .filter(session -> session.getNextAppointmentNumber() <= session.getMaxPatients())
                .map(this::convertToResponse)
                .toList();
    }

    // 2. Retrieve session by ID
    @Transactional(readOnly = true)
    public SessionResponse getSessionById(Long id) {

        Session session = sessionRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Session not found with ID: " + id));

        return convertToResponse(session);
    }

    // 3. Create session
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public SessionResponse createSession(SessionRequest request) {
        return createSession(request, false);
    }

    /** Creates a historical session only for the local API fixture endpoint. */
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public SessionResponse createHistoricalFixture(SessionRequest request) {
        return createSession(request, true);
    }

    private SessionResponse createSession(SessionRequest request, boolean allowHistorical) {

        validateSessionDetails(request, allowHistorical);

        validateDoctor(request.getDoctorId());

        validateRoom(
                request.getSessionType(),
                request.getRoomId());

        checkDoctorAvailability(
                request.getDoctorId(),
                request.getSessionDate(),
                request.getStartTime(),
                request.getEndTime(),
                null);

        checkRoomAvailability(
                request.getSessionType(),
                request.getRoomId(),
                request.getSessionDate(),
                request.getStartTime(),
                request.getEndTime(),
                null);

        Session session = convertToEntity(request);

        session.setStatus(Session.SessionStatus.SCHEDULED);
        session.setDelayMinutes(0);
        session.setNextAppointmentNumber(1);
        session.setNowServingNumber(0);

        Session savedSession = sessionRepository.save(session);

        return convertToResponse(savedSession);
    }

    // 4. Update session
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public SessionResponse updateSession(
            Long id,
            SessionRequest request) {

        Session existingSession = sessionRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Session not found with ID: " + id));

        if (existingSession.getStatus()
                != Session.SessionStatus.SCHEDULED) {

            throw new IllegalStateException(
                    "Only scheduled sessions can be updated.");
        }

        validateSessionDetails(request, false);

        validateDoctor(request.getDoctorId());

        validateRoom(
                request.getSessionType(),
                request.getRoomId());

        checkDoctorAvailability(
                request.getDoctorId(),
                request.getSessionDate(),
                request.getStartTime(),
                request.getEndTime(),
                id);

        checkRoomAvailability(
                request.getSessionType(),
                request.getRoomId(),
                request.getSessionDate(),
                request.getStartTime(),
                request.getEndTime(),
                id);

        existingSession.setDoctorId(request.getDoctorId());
        existingSession.setRoomId(request.getRoomId());
        existingSession.setSessionDate(request.getSessionDate());
        existingSession.setStartTime(request.getStartTime());
        existingSession.setEndTime(request.getEndTime());
        existingSession.setSessionType(request.getSessionType());
        existingSession.setMaxPatients(request.getMaxPatients());
        existingSession.setMinutesPerPatient(
                request.getMinutesPerPatient());
        existingSession.setConsultationFee(
                request.getConsultationFee());

        Session savedSession =
                sessionRepository.save(existingSession);

        return convertToResponse(savedSession);
    }

    // 5. Open session
    public SessionResponse openSession(Long id) {

        Session session = getSessionEntity(id);

        if (session.getStatus() != Session.SessionStatus.SCHEDULED) {
            throw new IllegalStateException(
                    "Only scheduled sessions can be opened.");
        }

        session.setStatus(Session.SessionStatus.OPEN);

        return publish(sessionRepository.save(session));
    }

    // 6. Close session
    public SessionResponse closeSession(Long id, CurrentUser actor) {

        Session session = getSessionEntity(id);

        assertCanOperateSession(session, actor, true);

        if (session.getStatus() != Session.SessionStatus.OPEN &&
                session.getStatus() != Session.SessionStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "Only open or in-progress sessions can be closed.");
        }

        session.setStatus(Session.SessionStatus.COMPLETED);

        return publish(sessionRepository.save(session));
    }

    /**
     * Marks an open session as being actively served by its doctor.
     * Keeping this transition on the server prevents the queue UI from
     * inventing a consultation state in the browser.
     */
    public SessionResponse startSession(Long id, CurrentUser actor) {
        Session session = getSessionEntity(id);
        assertCanOperateSession(session, actor, true);

        if (session.getStatus() != Session.SessionStatus.OPEN) {
            throw new IllegalStateException(
                    "Only open sessions can be started.");
        }

        session.setStatus(Session.SessionStatus.IN_PROGRESS);
        return publish(sessionRepository.save(session));
    }

    /**
     * Advances the persisted queue counter by one. The method is deliberately
     * transactional so every browser receives the same source-of-truth value.
     */
    public SessionResponse callNextPatient(Long id, CurrentUser actor) {
        Session session = getSessionEntity(id);
        assertCanOperateSession(session, actor, true);

        if (session.getStatus() != Session.SessionStatus.IN_PROGRESS) {
            throw new IllegalStateException(
                    "The session must be in progress before calling patients.");
        }

        Appointment nextAppointment = appointmentRepository
                .findBySessionIdOrderByAppointmentNumberAsc(session.getId())
                .stream()
                .filter(appointment -> appointment.getAppointmentNumber() > session.getNowServingNumber())
                .filter(appointment -> appointment.getAppointmentStatus() == Appointment.AppointmentStatus.BOOKED
                        || appointment.getAppointmentStatus() == Appointment.AppointmentStatus.ARRIVED)
                .min(Comparator.comparing(Appointment::getAppointmentNumber))
                .orElse(null);

        if (nextAppointment == null) {
            throw new IllegalStateException(
                    "There are no more booked patients in this session.");
        }

        // Select the next actual active appointment, rather than blindly
        // incrementing the counter into a cancelled or no-show appointment.
        session.setNowServingNumber(nextAppointment.getAppointmentNumber());
        Session savedSession = sessionRepository.save(session);

        notifyPatient(nextAppointment,
                "PATIENT_CALLED",
                "Patient called",
                "Your appointment number " + nextAppointment.getAppointmentNumber()
                        + " is now being called. Please proceed to the consultation area.",
                "APPOINTMENT");
        notifyThreePatientsAway(savedSession);
        publishQueueUpdates(savedSession, nextAppointment, "PATIENT_CALLED");

        return publish(savedSession);
    }

    // 7. Delay session
    public SessionResponse delaySession(
            Long id,
            Integer additionalDelayMinutes,
            CurrentUser actor,
            HttpServletRequest http) {

        Session session = getSessionEntity(id);
        assertManagerOrAdmin(actor);

        if (additionalDelayMinutes == null ||
                additionalDelayMinutes <= 0) {

            throw new IllegalArgumentException(
                    "Delay minutes must be greater than zero.");
        }

        if (session.getStatus() == Session.SessionStatus.CANCELLED ||
                session.getStatus() == Session.SessionStatus.COMPLETED) {

            throw new IllegalStateException(
                    "Completed or cancelled sessions cannot be delayed.");
        }

        int currentDelay = session.getDelayMinutes() == null
                ? 0 : session.getDelayMinutes();

        session.setDelayMinutes(
                Math.addExact(currentDelay, additionalDelayMinutes));

        List<Appointment> affectedAppointments = activeAppointments(session.getId());
        affectedAppointments.forEach(appointment ->
                appointment.setEstimatedAt(calculateEstimatedTime(session, appointment.getAppointmentNumber())));
        appointmentRepository.saveAll(affectedAppointments);

        Session savedSession = sessionRepository.save(session);
        affectedAppointments.forEach(appointment -> {
            notifyPatient(appointment,
                    "SESSION_DELAYED",
                    "Session delayed",
                    "Your session has been delayed by " + additionalDelayMinutes
                            + " minutes. Your estimated consultation time has been updated.",
                    "SESSION");
            publishQueueUpdateAfterCommit("SESSION_DELAYED", appointment, savedSession);
        });
        auditService.log(actor.id(), "SESSION_DELAYED", "SESSION", id, http);

        return publish(savedSession);
    }

    // 8. Cancel session
    public SessionResponse cancelSession(
            Long id,
            CurrentUser actor,
            HttpServletRequest http) {

        Session session = getSessionEntity(id);
        assertManagerOrAdmin(actor);

        if (session.getStatus() == Session.SessionStatus.COMPLETED) {
            throw new IllegalStateException(
                    "Completed sessions cannot be cancelled.");
        }

        if (session.getStatus() == Session.SessionStatus.CANCELLED) {
            throw new IllegalStateException(
                    "Session is already cancelled.");
        }

        List<Appointment> affectedAppointments = activeAppointments(session.getId());
        affectedAppointments.forEach(appointment -> {
            appointment.setAppointmentStatus(Appointment.AppointmentStatus.CANCELLED);
            appointment.setCancelledAt(java.time.Instant.now());
        });
        appointmentRepository.saveAll(affectedAppointments);

        session.setStatus(Session.SessionStatus.CANCELLED);

        Session savedSession = sessionRepository.save(session);
        affectedAppointments.forEach(appointment -> {
            notifyPatient(appointment,
                    "SESSION_CANCELLED",
                    "Session cancelled",
                    "Your session has been cancelled by the hospital. Please book another available session.",
                    "SESSION");
            publishQueueUpdateAfterCommit("SESSION_CANCELLED", appointment, savedSession);
        });
        auditService.log(actor.id(), "SESSION_CANCELLED", "SESSION", id, http);

        return publish(savedSession);
    }

    // 9. Check doctor availability
    private void checkDoctorAvailability(
            Long doctorId,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            Long excludeSessionId) {

        boolean overlapping =
                sessionRepository.existsDoctorOverlappingSession(
                        doctorId,
                        sessionDate,
                        startTime,
                        endTime,
                        Session.SessionStatus.CANCELLED,
                        excludeSessionId);

        if (overlapping) {
            throw new IllegalStateException(
                    "Doctor already has another session during this time.");
        }
    }

    // 10. Check room availability
    private void checkRoomAvailability(
            Session.SessionType sessionType,
            Long roomId,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            Long excludeSessionId) {

        if (sessionType == Session.SessionType.ONLINE) {
            return;
        }

        boolean overlapping =
                sessionRepository.existsRoomOverlappingSession(
                        roomId,
                        sessionDate,
                        startTime,
                        endTime,
                        Session.SessionStatus.CANCELLED,
                        excludeSessionId);

        if (overlapping) {
            throw new IllegalStateException(
                    "Room is already booked during this time.");
        }
    }

    // 11. Public availability check
    @Transactional(readOnly = true)
    public Map<String, Boolean> checkAvailability(
            Long doctorId,
            Long roomId,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            Session.SessionType sessionType) {

        validateTime(startTime, endTime);

        if (sessionDate == null ||
                sessionDate.isBefore(LocalDate.now(timeZones.businessZone()))) {

            throw new IllegalArgumentException(
                    "Session date must be today or a future date.");
        }

        validateFutureStart(sessionDate, startTime);

        validateDoctor(doctorId);
        validateRoom(sessionType, roomId);

        boolean doctorAvailable =
                !sessionRepository.existsDoctorOverlappingSession(
                        doctorId,
                        sessionDate,
                        startTime,
                        endTime,
                        Session.SessionStatus.CANCELLED,
                        null);

        boolean roomAvailable = true;

        if (sessionType == Session.SessionType.PHYSICAL) {

            roomAvailable =
                    !sessionRepository.existsRoomOverlappingSession(
                            roomId,
                            sessionDate,
                            startTime,
                            endTime,
                            Session.SessionStatus.CANCELLED,
                            null);
        }

        Map<String, Boolean> result = new HashMap<>();

        result.put("doctorAvailable", doctorAvailable);
        result.put("roomAvailable", roomAvailable);
        result.put("available", doctorAvailable && roomAvailable);

        return result;
    }

    // Find session entity by ID
    private Session getSessionEntity(Long id) {

        return sessionRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Session not found with ID: " + id));
    }

    private SessionResponse publish(Session session) {
        SessionResponse response = convertToResponse(session);
        messaging.convertAndSend("/topic/sessions/" + session.getId(), response);
        return response;
    }

    /** Returns appointments still affected by a session-level operational change. */
    private List<Appointment> activeAppointments(Long sessionId) {
        return appointmentRepository.findBySessionId(sessionId).stream()
                .filter(appointment -> appointment.getAppointmentStatus() == Appointment.AppointmentStatus.BOOKED
                        || appointment.getAppointmentStatus() == Appointment.AppointmentStatus.ARRIVED
                        || appointment.getAppointmentStatus() == Appointment.AppointmentStatus.IN_CONSULTATION)
                .toList();
    }

    private Instant calculateEstimatedTime(Session session, int appointmentNumber) {
        LocalDateTime sessionStart = session.getSessionDate().atTime(session.getStartTime());
        int waitingMinutes = (session.getDelayMinutes() == null ? 0 : session.getDelayMinutes())
                + ((appointmentNumber - 1) * session.getMinutesPerPatient());
        return sessionStart.plusMinutes(waitingMinutes)
                .atZone(timeZones.businessZone())
                .toInstant();
    }

    /** Sends the warning to the third waiting appointment after the current token. */
    private void notifyThreePatientsAway(Session session) {
        activeAppointments(session.getId()).stream()
                .filter(appointment -> appointment.getAppointmentStatus() == Appointment.AppointmentStatus.BOOKED
                        || appointment.getAppointmentStatus() == Appointment.AppointmentStatus.ARRIVED)
                .filter(appointment -> appointment.getAppointmentNumber() > session.getNowServingNumber())
                .sorted(Comparator.comparing(Appointment::getAppointmentNumber))
                .skip(2)
                .findFirst()
                .ifPresent(appointment -> notifyPatient(
                        appointment,
                        "PATIENT_THREE_AWAY",
                        "Three patients away",
                        "There are approximately three patients ahead of you. Please stay ready for your consultation.",
                        "APPOINTMENT"));
    }

    private void notifyPatient(Appointment appointment, String type, String title,
                               String message, String referenceType) {
        Long userId = patientRepository.findById(appointment.getPatientId())
                .map(patient -> patient.getUserId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Patient not found with ID: " + appointment.getPatientId()));
        notificationService.notifyUser(userId, type, title, message,
                referenceType, referenceType.equals("SESSION")
                        ? appointment.getSessionId() : appointment.getId());
    }

    private void publishQueueUpdates(Session session, Appointment highlighted, String eventType) {
        activeAppointments(session.getId()).forEach(appointment ->
                publishQueueUpdateAfterCommit(
                        appointment.getId().equals(highlighted.getId())
                                ? eventType : "QUEUE_UPDATED",
                        appointment,
                        session));
    }

    private void publishQueueUpdateAfterCommit(String eventType, Appointment appointment, Session session) {
        QueueUpdateMessage message = new QueueUpdateMessage(
                eventType,
                appointment.getId(),
                session.getId(),
                appointment.getPatientId(),
                appointment.getAppointmentNumber(),
                appointment.getAppointmentStatus(),
                session.getNowServingNumber(),
                appointment.getArrivedAt(),
                appointment.getEstimatedAt(),
                java.time.Instant.now());

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    messaging.convertAndSend("/topic/queue/" + session.getId(), message);
                }
            });
        } else {
            messaging.convertAndSend("/topic/queue/" + session.getId(), message);
        }
    }

    private void assertManagerOrAdmin(CurrentUser actor) {
        if (actor == null || (actor.role() != UserRole.MANAGER && actor.role() != UserRole.ADMIN)) {
            throw new org.springframework.security.access.AccessDeniedException(
                    "Only a manager or administrator may operate a session.");
        }
    }

    private void assertCanOperateSession(
            Session session,
            CurrentUser actor,
            boolean allowDoctor) {

        if (actor == null) {
            throw new IllegalStateException("Authenticated user is required.");
        }

        if (actor.role() == UserRole.ADMIN || actor.role() == UserRole.MANAGER) {
            return;
        }

        if (allowDoctor && actor.role() == UserRole.DOCTOR) {
            Doctor doctor = doctorRepository.findById(session.getDoctorId())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Doctor not found for this session."));

            if (actor.id().equals(doctor.getUserId())) {
                return;
            }
        }

        throw new org.springframework.security.access.AccessDeniedException(
                "You are not allowed to operate this session.");
    }

    // Validate doctor
    private void validateDoctor(Long doctorId) {

        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Doctor not found with ID: " + doctorId));

        if (!doctor.isActive()) {
            throw new IllegalStateException(
                    "Cannot create a session for an inactive doctor.");
        }
    }

    // Validate room
    private void validateRoom(
            Session.SessionType sessionType,
            Long roomId) {

        if (sessionType == null) {
            throw new IllegalArgumentException(
                    "Session type is required.");
        }

        if (sessionType == Session.SessionType.PHYSICAL) {

            if (roomId == null) {
                throw new IllegalArgumentException(
                        "Room ID is required for physical sessions.");
            }

            Room room = roomRepository.findById(roomId)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "Room not found with ID: " + roomId));

            if (!room.isActive()) {
                throw new IllegalStateException(
                        "Selected room is not active.");
            }

        } else if (sessionType == Session.SessionType.ONLINE) {

            if (roomId != null) {
                throw new IllegalArgumentException(
                        "Online sessions must not have a room ID.");
            }
        }
    }

    // Validate session details
    private void validateSessionDetails(SessionRequest request, boolean allowHistorical) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Session details are required.");
        }

        if (request.getDoctorId() == null ||
                request.getDoctorId() <= 0) {

            throw new IllegalArgumentException(
                    "Valid doctor ID is required.");
        }

        if (request.getSessionDate() == null ||
                (!allowHistorical && request.getSessionDate().isBefore(LocalDate.now(timeZones.businessZone())))) {

            throw new IllegalArgumentException(
                    "Session date must be today or a future date.");
        }

        validateTime(
                request.getStartTime(),
                request.getEndTime());

        if (!allowHistorical) validateFutureStart(request.getSessionDate(), request.getStartTime());

        if (request.getMaxPatients() == null ||
                request.getMaxPatients() < 1 ||
                request.getMaxPatients() > 60) {

            throw new IllegalArgumentException(
                    "Maximum patients must be between 1 and 60.");
        }

        if (request.getMinutesPerPatient() == null ||
                request.getMinutesPerPatient() < 5 ||
                request.getMinutesPerPatient() > 30) {

            throw new IllegalArgumentException(
                    "Minutes per patient must be between 5 and 30.");
        }

        validateConsultationFee(request.getConsultationFee());
    }

    // Validate session time
    private void validateTime(
            LocalTime startTime,
            LocalTime endTime) {

        if (startTime == null || endTime == null) {
            throw new IllegalArgumentException(
                    "Start time and end time are required.");
        }

        if (!endTime.isAfter(startTime)) {
            throw new IllegalArgumentException(
                    "End time must be after start time.");
        }
    }

    private void validateFutureStart(
            LocalDate sessionDate,
            LocalTime startTime) {

        if (sessionDate.equals(LocalDate.now(timeZones.businessZone()))
                && !startTime.isAfter(LocalTime.now(timeZones.businessZone()))) {
            throw new IllegalArgumentException(
                    "A session starting today must have a future start time.");
        }
    }

    private void validateConsultationFee(BigDecimal fee) {
        if (fee == null || fee.signum() < 0) {
            throw new IllegalArgumentException(
                    "Consultation fee cannot be negative or empty.");
        }

        BigDecimal normalized = fee.stripTrailingZeros();
        int fractionDigits = Math.max(0, normalized.scale());
        int integerDigits = Math.max(
                0,
                normalized.precision() - normalized.scale());

        // Match PostgreSQL NUMERIC(12,2) before the request reaches the DB.
        if (fractionDigits > 2 || integerDigits > 10) {
            throw new IllegalArgumentException(
                    "Consultation fee must contain at most 10 integer digits and 2 decimals.");
        }
    }
}
