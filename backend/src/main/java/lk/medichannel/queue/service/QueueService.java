
package lk.medichannel.queue.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;
import lk.medichannel.appointment.repository.AppointmentRepository;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionStatus;
import lk.medichannel.session.repository.SessionRepository;

import lk.medichannel.queue.dto.QueueResponse;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class QueueService {

    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;

    public QueueService(
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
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

        return toResponse(nextPatient, session);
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

        return toResponse(appointment, session);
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

        return toResponse(appointment, session);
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

        return toResponse(appointment, session);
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
}

