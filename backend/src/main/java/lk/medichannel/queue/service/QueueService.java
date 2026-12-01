
package lk.medichannel.queue.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;
import lk.medichannel.appointment.repository.AppointmentRepository;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionStatus;
import lk.medichannel.session.repository.SessionRepository;

import lk.medichannel.queue.dto.QueueResponse;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.patient.PatientRepository;

import lk.medichannel.websocket.controller.QueueWebSocketController;
import lk.medichannel.websocket.dto.QueueUpdateMessage;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Instant;
import java.util.List;

@Service
public class QueueService {

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;
    private final QueueWebSocketController queueWebSocketController;
    private final PatientRepository patientRepository;
    private final NotificationService notificationService;

    public QueueService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository,
            QueueWebSocketController queueWebSocketController,
            PatientRepository patientRepository,
            NotificationService notificationService
    ) {
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
        this.queueWebSocketController = queueWebSocketController;
        this.patientRepository = patientRepository;
        this.notificationService = notificationService;
    }

    // Call next arrived patient
    @Transactional
    public QueueResponse callNextPatient(Long sessionId) {

        Session session = sessionRepository.findByIdForUpdate(sessionId)
                .orElseThrow(() ->
                        new RuntimeException("Session not found")
                );

        if (session.getStatus() != SessionStatus.OPEN &&
                session.getStatus() != SessionStatus.IN_PROGRESS) {

            throw new RuntimeException(
                    "Session must be OPEN or IN_PROGRESS"
            );
        }

        List<Appointment> currentPatient =
                appointmentRepository.findBySessionIdAndAppointmentStatus(
                        sessionId,
                        AppointmentStatus.IN_CONSULTATION
                );

        if (!currentPatient.isEmpty()) {
            throw new RuntimeException(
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
            throw new RuntimeException(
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

        notifyPatient(nextPatient,
                "PATIENT_CALLED",
                "Patient called",
                "Your appointment number " + nextPatient.getAppointmentNumber()
                        + " is now being called.");
        notifyPatient(nextPatient,
                "CONSULTATION_STARTED",
                "Consultation started",
                "Your doctor has started your consultation. Please enter the consultation room.");
        notifyThreePatientsAway(session);

        QueueResponse response = toResponse(nextPatient, session);

        // Broadcast the new now-serving value to every active appointment so
        // each patient's queue view recalculates patients ahead immediately.
        appointmentRepository.findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
                        sessionId,
                        List.of(AppointmentStatus.BOOKED, AppointmentStatus.ARRIVED,
                                AppointmentStatus.IN_CONSULTATION))
                .forEach(appointment -> publishQueueUpdate(
                        appointment.getId().equals(nextPatient.getId())
                                ? "NOW_SERVING" : "QUEUE_UPDATED",
                        appointment,
                        session));

        return response;
    }

    // Mark patient as arrived
    @Transactional
    public QueueResponse markPatientArrived(Long appointmentId) {

        Appointment appointment = getAppointment(appointmentId);

        if (appointment.getAppointmentStatus()
                != AppointmentStatus.BOOKED) {

            throw new RuntimeException(
                    "Only booked appointments can be marked as arrived"
            );
        }

        Session session = sessionRepository.findById(
                appointment.getSessionId()
        ).orElseThrow(() ->
                new RuntimeException("Session not found")
        );

        appointment.setAppointmentStatus(
                AppointmentStatus.ARRIVED
        );

        appointment.setArrivedAt(Instant.now());

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        // Broadcast PATIENT_ARRIVED event
        publishQueueUpdate(
                "PATIENT_ARRIVED",
                appointment,
                session
        );

        return response;
    }

    // Complete current consultation
    @Transactional
    public QueueResponse completeAppointment(Long appointmentId) {

        Appointment appointment = getAppointment(appointmentId);

        if (appointment.getAppointmentStatus()
                != AppointmentStatus.IN_CONSULTATION) {

            throw new RuntimeException(
                    "Only patients in consultation can be completed"
            );
        }

        Session session = sessionRepository.findById(
                appointment.getSessionId()
        ).orElseThrow(() ->
                new RuntimeException("Session not found")
        );

        appointment.setAppointmentStatus(
                AppointmentStatus.COMPLETED
        );

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        // Broadcast CONSULTATION_COMPLETED event
        publishQueueUpdate(
                "CONSULTATION_COMPLETED",
                appointment,
                session
        );

        return response;
    }

    // Mark patient as no-show
    @Transactional
    public QueueResponse markPatientNoShow(Long appointmentId) {

        Appointment appointment = getAppointment(appointmentId);

        if (appointment.getAppointmentStatus() != AppointmentStatus.BOOKED &&
                appointment.getAppointmentStatus() != AppointmentStatus.ARRIVED) {

            throw new RuntimeException(
                    "Only booked or arrived patients can be marked as no-show"
            );
        }

        Session session = sessionRepository.findById(
                appointment.getSessionId()
        ).orElseThrow(() ->
                new RuntimeException("Session not found")
        );

        appointment.setAppointmentStatus(
                AppointmentStatus.NO_SHOW
        );

        appointmentRepository.save(appointment);

        QueueResponse response = toResponse(appointment, session);

        // Broadcast PATIENT_NO_SHOW event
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

    // Retrieve current queue
    @Transactional(readOnly = true)
    public List<QueueResponse> getQueue(Long sessionId) {

        Session session = sessionRepository.findById(sessionId)
                .orElseThrow(() ->
                        new RuntimeException("Session not found")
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

    // Find appointment
    private Appointment getAppointment(Long appointmentId) {

        return appointmentRepository.findById(appointmentId)
                .orElseThrow(() ->
                        new RuntimeException("Appointment not found")
                );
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

    private void notifyPatient(Appointment appointment, String type, String title, String message) {
        Long userId = patientRepository.findById(appointment.getPatientId())
                .map(patient -> patient.getUserId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Patient not found with ID: " + appointment.getPatientId()));
        notificationService.notifyUser(userId, type, title, message,
                "APPOINTMENT", appointment.getId());
    }

    private void notifyThreePatientsAway(Session session) {
        appointmentRepository.findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
                        session.getId(),
                        List.of(AppointmentStatus.BOOKED, AppointmentStatus.ARRIVED))
                .stream()
                .filter(appointment -> appointment.getAppointmentNumber() > session.getNowServingNumber())
                .skip(2)
                .findFirst()
                .ifPresent(appointment -> notifyPatient(
                        appointment,
                        "PATIENT_THREE_AWAY",
                        "Three patients away",
                        "There are approximately three patients ahead of you. Please stay ready for your consultation."));
    }
}
