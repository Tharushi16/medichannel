
package lk.medichannel.queue.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;
import lk.medichannel.appointment.repository.AppointmentRepository;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionStatus;
import lk.medichannel.session.repository.SessionRepository;

import lk.medichannel.queue.dto.QueueResponse;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;

import lk.medichannel.security.CurrentUser;
import lk.medichannel.user.UserRole;

import lk.medichannel.websocket.controller.QueueWebSocketController;
import lk.medichannel.websocket.dto.QueueUpdateMessage;

import lk.medichannel.exception.ResourceNotFoundException;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

@Service
public class QueueService {

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final QueueWebSocketController queueWebSocketController;
    private final PatientRepository patientRepository;
    private final NotificationService notificationService;
    private final DoctorRepository doctorRepository;

    public QueueService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            QueueWebSocketController queueWebSocketController,
            PatientRepository patientRepository,
            NotificationService notificationService,
            DoctorRepository doctorRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.queueWebSocketController = queueWebSocketController;
        this.patientRepository = patientRepository;
        this.notificationService = notificationService;
        this.doctorRepository = doctorRepository;
    }

    // Validate IDs
    private void validateId(Long id, String fieldName) {

        if (id == null || id <= 0) {
            throw new IllegalArgumentException(
                    fieldName + " must be a positive number"
            );
        }
    }

    // Check whether session is OPEN or IN_PROGRESS
    private void validateActiveSession(Session session) {

        if (session.getStatus() != SessionStatus.OPEN &&
                session.getStatus() != SessionStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "Session must be OPEN or IN_PROGRESS to perform this operation"
            );
        }
    }

    // Find session or throw 404
    private Session getSession(Long sessionId) {

        validateId(sessionId, "Session ID");

        return sessionRepository.findById(sessionId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Session not found with ID: " + sessionId
                        )
                );
    }

    // Find appointment or throw 404
    private Appointment getAppointment(Long appointmentId) {

        validateId(appointmentId, "Appointment ID");

        return appointmentRepository.findById(appointmentId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Appointment not found with ID: " + appointmentId
                        )
                );
    }

    // Retrieve only the logged-in customer's own queue entry
    @Transactional(readOnly = true)
    public List<QueueResponse> getPatientQueue(
            Long sessionId,
            CurrentUser actor
    ) {

        Session session = getSession(sessionId);

        if (actor == null || actor.role() != UserRole.CUSTOMER) {
            throw new AccessDeniedException(
                    "Only customers can access their personal queue."
            );
        }

        Patient patient = patientRepository.findByUserId(actor.id())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Patient profile not found."
                        )
                );

        return appointmentRepository.findByPatientId(patient.getId())
                .stream()
                .filter(appointment ->
                        appointment.getSessionId().equals(sessionId)
                )
                .filter(appointment ->
                        appointment.getAppointmentStatus() == AppointmentStatus.BOOKED
                                || appointment.getAppointmentStatus() == AppointmentStatus.ARRIVED
                                || appointment.getAppointmentStatus() == AppointmentStatus.IN_CONSULTATION
                )
                .sorted(Comparator.comparing(
                        Appointment::getAppointmentNumber
                ))
                .map(appointment -> toResponse(appointment, session))
                .toList();
    }

    // Call next arrived patient
    @Transactional
    public QueueResponse callNextPatient(Long sessionId, CurrentUser actor) {

        validateId(sessionId, "Session ID");

        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Session not found with ID: " + sessionId
                        )
                );

        validateActiveSession(session);
        assertSessionStaffAccess(
                session,
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        List<Appointment> currentPatient =
                appointmentRepository.findBySessionIdAndAppointmentStatus(
                        sessionId,
                        AppointmentStatus.IN_CONSULTATION
                );

        if (!currentPatient.isEmpty()) {

            throw new IllegalStateException(
                    "Complete the current consultation before calling the next patient"
            );
        }

        List<Appointment> arrivedPatients =
                appointmentRepository
                        .findBySessionIdAndAppointmentStatusOrderByAppointmentNumberAsc(
                                sessionId,
                                AppointmentStatus.ARRIVED
                        );

        if (arrivedPatients.isEmpty()) {

            throw new IllegalStateException(
                    "No arrived patients waiting in the queue"
            );
        }

        Appointment nextPatient = arrivedPatients.get(0);

        nextPatient.setAppointmentStatus(
                AppointmentStatus.IN_CONSULTATION
        );

        session.setNowServingNumber(
                nextPatient.getAppointmentNumber()
        );

        session.setStatus(SessionStatus.IN_PROGRESS);

        int delay = session.getDelayMinutes() == null
                ? 0 : session.getDelayMinutes();

        nextPatient.setEstimatedAt(
                Instant.now().plusSeconds(delay * 60L)
        );

        appointmentRepository.save(nextPatient);
        sessionRepository.save(session);

        notifyPatient(
                nextPatient,
                "PATIENT_CALLED",
                "Patient called",
                "Your appointment number " + nextPatient.getAppointmentNumber()
                        + " is now being called."
        );

        notifyPatient(
                nextPatient,
                "CONSULTATION_STARTED",
                "Consultation started",
                "Your doctor has started your consultation. Please enter the consultation room."
        );

        notifyThreePatientsAway(session);

        QueueResponse response = toResponse(nextPatient, session);

        // Broadcast queue updates
        appointmentRepository.findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
                        sessionId,
                        List.of(
                                AppointmentStatus.BOOKED,
                                AppointmentStatus.ARRIVED,
                                AppointmentStatus.IN_CONSULTATION
                        )
                )
                .forEach(appointment -> publishQueueUpdate(
                        appointment.getId().equals(nextPatient.getId())
                                ? "NOW_SERVING" : "QUEUE_UPDATED",
                        appointment,
                        session
                ));

        return response;
    }

    // Mark patient as arrived
    @Transactional
    public QueueResponse markPatientArrived(Long appointmentId, CurrentUser actor) {

        Appointment appointment = getAppointment(appointmentId);

        Session session = getSession(appointment.getSessionId());

        validateActiveSession(session);
        requireRole(actor, UserRole.CASHIER, UserRole.MANAGER, UserRole.ADMIN);

        if (appointment.getAppointmentStatus() != AppointmentStatus.BOOKED) {

            throw new IllegalStateException(
                    "Only booked appointments can be marked as arrived"
            );
        }

        appointment.setAppointmentStatus(
                AppointmentStatus.ARRIVED
        );

        appointment.setArrivedAt(Instant.now());

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        publishQueueUpdate(
                "PATIENT_ARRIVED",
                appointment,
                session
        );

        return response;
    }

    // Complete current consultation
    @Transactional
    public QueueResponse completeAppointment(Long appointmentId, CurrentUser actor) {

        Appointment appointment = getAppointment(appointmentId);

        Session session = getSession(appointment.getSessionId());

        assertSessionStaffAccess(
                session,
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.ADMIN
        );

        if (session.getStatus() != SessionStatus.IN_PROGRESS) {

            throw new IllegalStateException(
                    "Session must be IN_PROGRESS to complete an appointment"
            );
        }

        if (appointment.getAppointmentStatus()
                != AppointmentStatus.IN_CONSULTATION) {

            throw new IllegalStateException(
                    "Only patients in consultation can be completed"
            );
        }

        appointment.setAppointmentStatus(
                AppointmentStatus.COMPLETED
        );

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        publishQueueUpdate(
                "CONSULTATION_COMPLETED",
                appointment,
                session
        );

        return response;
    }

    // Mark patient as no-show
    @Transactional
    public QueueResponse markPatientNoShow(Long appointmentId, CurrentUser actor) {

        Appointment appointment = getAppointment(appointmentId);

        Session session = getSession(appointment.getSessionId());

        validateActiveSession(session);
        assertSessionStaffAccess(
                session,
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.CASHIER,
                UserRole.ADMIN
        );

        if (appointment.getAppointmentStatus() != AppointmentStatus.BOOKED &&
                appointment.getAppointmentStatus() != AppointmentStatus.ARRIVED) {

            throw new IllegalStateException(
                    "Only booked or arrived patients can be marked as no-show"
            );
        }

        appointment.setAppointmentStatus(
                AppointmentStatus.NO_SHOW
        );

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        publishQueueUpdate(
                "PATIENT_NO_SHOW",
                appointment,
                session
        );

        return response;
    }

    // Publish queue update after database transaction commits
    private void publishQueueUpdate(
            String eventType,
            Appointment appointment,
            Session session
    ) {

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
                Instant.now()
        );

        if (TransactionSynchronizationManager.isSynchronizationActive()) {

            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {

                        @Override
                        public void afterCommit() {

                            queueWebSocketController.broadcastQueueUpdate(
                                    message
                            );
                        }
                    }
            );

        } else {

            queueWebSocketController.broadcastQueueUpdate(message);
        }
    }

    // Retrieve current queue for authorized staff
    @Transactional(readOnly = true)
    public List<QueueResponse> getQueue(Long sessionId, CurrentUser actor) {

        Session session = getSession(sessionId);
        assertSessionStaffAccess(
                session,
                actor,
                UserRole.DOCTOR,
                UserRole.MANAGER,
                UserRole.CASHIER,
                UserRole.ADMIN
        );

        List<Appointment> appointments =
                appointmentRepository
                        .findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
                                sessionId,
                                List.of(
                                        AppointmentStatus.BOOKED,
                                        AppointmentStatus.ARRIVED,
                                        AppointmentStatus.IN_CONSULTATION
                                )
                        );

        return appointments.stream()
                .map(appointment -> toResponse(appointment, session))
                .toList();
    }

    // Convert entity into response DTO
    private QueueResponse toResponse(
            Appointment appointment,
            Session session
    ) {

        return new QueueResponse(
                appointment.getId(),
                appointment.getSessionId(),
                appointment.getPatientId(),
                appointment.getAppointmentNumber(),
                appointment.getAppointmentStatus(),
                session.getNowServingNumber(),
                appointment.getArrivedAt(),
                appointment.getEstimatedAt()
        );
    }

    // Send notification to patient
    private void notifyPatient(
            Appointment appointment,
            String type,
            String title,
            String message
    ) {

        Long userId = patientRepository.findById(appointment.getPatientId())
                .map(patient -> patient.getUserId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Patient not found with ID: " + appointment.getPatientId()
                        )
                );

        notificationService.notifyUser(
                userId,
                type,
                title,
                message,
                "APPOINTMENT",
                appointment.getId()
        );
    }

    // Notify patient who is approximately three places away
    private void notifyThreePatientsAway(Session session) {

        appointmentRepository.findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
                        session.getId(),
                        List.of(
                                AppointmentStatus.BOOKED,
                                AppointmentStatus.ARRIVED
                        )
                )
                .stream()
                .filter(appointment ->
                        appointment.getAppointmentNumber() > session.getNowServingNumber()
                )
                .skip(2)
                .findFirst()
                .ifPresent(appointment -> notifyPatient(
                        appointment,
                        "PATIENT_THREE_AWAY",
                        "Three patients away",
                        "There are approximately three patients ahead of you. Please stay ready for your consultation."
                ));
    }

    // Enforce role and doctor ownership in the service layer as well as the controller.
    private void assertSessionStaffAccess(
            Session session,
            CurrentUser actor,
            UserRole... allowedRoles
    ) {
        requireRole(actor, allowedRoles);

        if (actor.role() == UserRole.DOCTOR) {
            Doctor doctor = doctorRepository.findByUserId(actor.id())
                    .orElseThrow(() -> new AccessDeniedException(
                            "Doctor profile is not available for this account."
                    ));

            if (!doctor.getId().equals(session.getDoctorId())) {
                throw new AccessDeniedException(
                        "You may only manage the queue for your own sessions."
                );
            }
        }
    }

    private void requireRole(CurrentUser actor, UserRole... allowedRoles) {
        if (actor == null || actor.role() == null) {
            throw new AccessDeniedException("Authentication is required.");
        }

        for (UserRole allowedRole : allowedRoles) {
            if (actor.role() == allowedRole) {
                return;
            }
        }

        throw new AccessDeniedException(
                "You are not allowed to perform this queue operation."
        );
    }

}
