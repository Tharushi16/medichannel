package lk.medichannel.chat.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.chat.dto.ChatDtos;
import lk.medichannel.chat.entity.ChatMessage;
import lk.medichannel.chat.repository.ChatMessageRepository;
import lk.medichannel.consultation.entity.Consultation;
import lk.medichannel.consultation.repository.ConsultationRepository;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.exception.ResourceNotFoundException;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.UserRole;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Persists private consultation chat messages with the same ownership rules as medical notes. */
@Service
public class ChatService {
    private final ChatMessageRepository messages;
    private final ConsultationRepository consultations;
    private final AppointmentRepository appointments;
    private final SessionRepository sessions;
    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final CryptoService crypto;

    public ChatService(ChatMessageRepository messages, ConsultationRepository consultations,
                       AppointmentRepository appointments, SessionRepository sessions,
                       DoctorRepository doctors, PatientRepository patients, CryptoService crypto) {
        this.messages = messages;
        this.consultations = consultations;
        this.appointments = appointments;
        this.sessions = sessions;
        this.doctors = doctors;
        this.patients = patients;
        this.crypto = crypto;
    }

    @Transactional(readOnly = true)
    public List<ChatDtos.Response> list(Long consultationId, CurrentUser actor) {
        Consultation consultation = consultation(consultationId);
        assertAccess(consultation, actor);
        return messages.findByConsultationIdOrderBySentAtAsc(consultationId).stream().map(this::response).toList();
    }

    @Transactional
    public ChatDtos.Response send(Long consultationId, ChatDtos.SendRequest request, CurrentUser actor) {
        Consultation consultation = consultation(consultationId);
        assertAccess(consultation, actor);

        Appointment appointment = appointments.findById(consultation.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found for consultation."));

        if (consultation.getCompletedAt() != null
                || appointment.getAppointmentStatus() != Appointment.AppointmentStatus.IN_CONSULTATION) {
            throw new IllegalStateException("Ended consultation chat is read-only.");
        }
        if (request == null || request.message() == null || request.message().isBlank()) {
            throw new IllegalArgumentException("Chat message cannot be empty.");
        }

        String text = request.message().trim();
        if (text.length() > 1000) {
            throw new IllegalArgumentException("Chat messages cannot exceed 1000 characters.");
        }
        ChatMessage message = new ChatMessage();
        message.setConsultationId(consultationId);
        message.setSenderUserId(actor.id());
        message.setMessageEncrypted(crypto.encrypt(text));
        message.setMessageLength((short) text.length());
        return response(messages.saveAndFlush(message));
    }

    /** Validates a typing event against the same consultation ownership rule as chat messages. */
    @Transactional(readOnly = true)
    public void assertCanAccess(Long consultationId, CurrentUser actor) {
        Consultation consultation = consultation(consultationId);
        assertAccess(consultation, actor);

        Appointment appointment = appointments.findById(consultation.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found for consultation."));

        if (consultation.getCompletedAt() != null
                || appointment.getAppointmentStatus() != Appointment.AppointmentStatus.IN_CONSULTATION) {
            throw new IllegalStateException("Typing is disabled for an ended consultation.");
        }
    }

    private Consultation consultation(Long id) {
        return consultations.findById(id).orElseThrow(() -> new ResourceNotFoundException("Consultation not found."));
    }

    private void assertAccess(Consultation consultation, CurrentUser actor) {
        Appointment appointment = appointments.findById(consultation.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found for consultation."));
        Session session = sessions.findById(appointment.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found for consultation."));
        if (session.getSessionType() != Session.SessionType.ONLINE) {
            throw new AccessDeniedException("Chat is available only for online consultations.");
        }
        if (actor == null) throw new AccessDeniedException("Authenticated user is required.");
        if (actor.role() == UserRole.CUSTOMER) {
            Patient patient = patients.findByUserId(actor.id()).orElseThrow(() -> new AccessDeniedException("Patient profile not found."));
            if (!patient.getId().equals(appointment.getPatientId())) throw new AccessDeniedException("You are not part of this consultation.");
            return;
        }
        if (actor.role() == UserRole.DOCTOR) {
            Doctor doctor = doctors.findById(session.getDoctorId()).orElseThrow(() -> new IllegalArgumentException("Doctor not found."));
            if (actor.id().equals(doctor.getUserId())) return;
        }
        throw new AccessDeniedException("You are not part of this consultation.");
    }

    private ChatDtos.Response response(ChatMessage message) {
        String text;
        try { text = crypto.decrypt(message.getMessageEncrypted()); }
        catch (IllegalArgumentException ignored) { text = null; }
        return new ChatDtos.Response(message.getId(), message.getConsultationId(), message.getSenderUserId(), text, message.getSentAt());
    }
}
