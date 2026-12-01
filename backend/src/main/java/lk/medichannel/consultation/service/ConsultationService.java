package lk.medichannel.consultation.service;

import jakarta.servlet.http.HttpServletRequest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.audit.AuditService;
import lk.medichannel.consultation.dto.ConsultationDtos;
import lk.medichannel.consultation.entity.Consultation;
import lk.medichannel.consultation.entity.Consultation.PrescriptionStatus;
import lk.medichannel.consultation.repository.ConsultationRepository;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.UserRole;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

/** Owns medical-record access, encryption, lifecycle and audit behaviour. */
@Service
public class ConsultationService {
    private final ConsultationRepository consultations;
    private final AppointmentRepository appointments;
    private final SessionRepository sessions;
    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final CryptoService crypto;
    private final AuditService audit;
    private final ObjectMapper objectMapper;
    private final NotificationService notifications;

    public ConsultationService(ConsultationRepository consultations,
                                AppointmentRepository appointments,
                                SessionRepository sessions,
                                DoctorRepository doctors,
                                PatientRepository patients,
                                CryptoService crypto,
                                AuditService audit,
                                ObjectMapper objectMapper,
                                NotificationService notifications) {
        this.consultations = consultations;
        this.appointments = appointments;
        this.sessions = sessions;
        this.doctors = doctors;
        this.patients = patients;
        this.crypto = crypto;
        this.audit = audit;
        this.objectMapper = objectMapper;
        this.notifications = notifications;
    }

    @Transactional
    public ConsultationDtos.Response save(Long appointmentId,
                                          ConsultationDtos.SaveRequest request,
                                          CurrentUser actor,
                                          HttpServletRequest http) {
        Appointment appointment = appointment(appointmentId);
        assertDoctorAppointment(appointment, actor);

        if (appointment.getAppointmentStatus() != Appointment.AppointmentStatus.IN_CONSULTATION) {
            throw new IllegalStateException("The appointment must be in consultation before medical details can be saved.");
        }

        Consultation record = consultations.findByAppointmentId(appointmentId)
                .orElseGet(() -> {
                    Consultation created = new Consultation();
                    created.setAppointmentId(appointmentId);
                    created.setStartedAt(Instant.now());
                    return created;
                });

        if (record.getCompletedAt() != null) {
            throw new IllegalStateException("Completed consultation records are read-only.");
        }

        if (request.complete() && (blank(request.diagnosisSummary()) || blank(request.advice())
                || blank(request.consultationNotes()))) {
            throw new IllegalArgumentException("Diagnosis, advice and consultation notes are required to complete a consultation.");
        }
        if (!blank(request.diagnosisSummary())) record.setDiagnosisSummaryEncrypted(crypto.encrypt(request.diagnosisSummary().trim()));
        if (!blank(request.advice())) record.setAdviceEncrypted(crypto.encrypt(request.advice().trim()));
        // A consultation may be clinical advice only. An empty list explicitly
        // clears an earlier draft prescription instead of forcing a medicine.
        boolean hasPrescription = request.prescriptions() != null && !request.prescriptions().isEmpty();
        record.setPrescriptionEncrypted(hasPrescription ? crypto.encrypt(encodePrescriptions(request.prescriptions())) : null);
        record.setPrescriptionStatus(hasPrescription ? PrescriptionStatus.PENDING : PrescriptionStatus.NONE);
        record.setPrescriptionDispensedAt(null);
        record.setPrescriptionDispensedBy(null);
        if (!blank(request.consultationNotes())) record.setConsultationNotesEncrypted(crypto.encrypt(request.consultationNotes().trim()));

        if (request.complete()) {
            record.setCompletedAt(Instant.now());
            appointment.setAppointmentStatus(Appointment.AppointmentStatus.COMPLETED);
            appointments.save(appointment);
        }

        Consultation saved = consultations.saveAndFlush(record);
        if (request.complete() && hasPrescription) {
            notifications.notifyRole(UserRole.PHARMACY, "PRESCRIPTION_READY", "Prescription ready for dispensing",
                    "A completed consultation has a prescription ready for pharmacy processing. Consultation #" + saved.getId(),
                    "CONSULTATION", saved.getId());
        }
        if (request.complete()) {
            notifications.notifyRole(UserRole.CASHIER, "PAYMENT_REVIEW", "Payment review required",
                    "Consultation #" + saved.getId() + " is complete. Check the appointment payment status before closing the account.",
                    "APPOINTMENT", appointment.getId());
        }
        audit.log(actor.id(), request.complete() ? "CONSULTATION_COMPLETED" : "CONSULTATION_SAVED",
                "CONSULTATION", saved.getId(), http);
        return response(saved);
    }

    @Transactional
    public ConsultationDtos.Response open(Long appointmentId, CurrentUser actor, HttpServletRequest http) {
        Appointment appointment = appointment(appointmentId);
        assertDoctorAppointment(appointment, actor);
        if (appointment.getAppointmentStatus() != Appointment.AppointmentStatus.IN_CONSULTATION) {
            throw new IllegalStateException("The appointment must be in consultation before the consultation room can open.");
        }
        Consultation record = consultations.findByAppointmentId(appointmentId).orElseGet(() -> {
            Consultation created = new Consultation();
            created.setAppointmentId(appointmentId);
            created.setStartedAt(Instant.now());
            return consultations.save(created);
        });
        audit.log(actor.id(), "CONSULTATION_ROOM_OPENED", "CONSULTATION", record.getId(), http);
        return response(record);
    }

    @Transactional(readOnly = true)
    public ConsultationDtos.Response getByAppointment(Long appointmentId,
                                                       CurrentUser actor,
                                                       HttpServletRequest http) {
        Appointment appointment = appointment(appointmentId);
        assertMedicalAccess(appointment, actor);
        Consultation record = consultations.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Consultation record not found."));
        audit.log(actor.id(), "CONSULTATION_RECORD_OPENED", "CONSULTATION", record.getId(), http);
        return response(record);
    }

    private Appointment appointment(Long id) {
        return appointments.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found with ID: " + id));
    }

    private void assertDoctorAppointment(Appointment appointment, CurrentUser actor) {
        if (actor == null || actor.role() != UserRole.DOCTOR) {
            throw new AccessDeniedException("Only the treating doctor may update this consultation.");
        }
        Session session = sessions.findById(appointment.getSessionId())
                .orElseThrow(() -> new IllegalArgumentException("Session not found for appointment."));
        Doctor doctor = doctors.findById(session.getDoctorId())
                .orElseThrow(() -> new IllegalArgumentException("Doctor not found for session."));
        if (!actor.id().equals(doctor.getUserId())) {
            throw new AccessDeniedException("You are not the treating doctor for this appointment.");
        }
    }

    private void assertMedicalAccess(Appointment appointment, CurrentUser actor) {
        if (actor == null) {
            throw new AccessDeniedException("Authenticated user is required.");
        }
        if (actor.role() == UserRole.DOCTOR) {
            assertDoctorAppointment(appointment, actor);
            return;
        }
        if (actor.role() == UserRole.CUSTOMER) {
            Patient patient = patients.findByUserId(actor.id())
                    .orElseThrow(() -> new AccessDeniedException("Patient profile not found."));
            if (!patient.getId().equals(appointment.getPatientId())) {
                throw new AccessDeniedException("You may only access your own consultation.");
            }
            return;
        }
        throw new AccessDeniedException("Managers and administrators cannot read medical records.");
    }

    private ConsultationDtos.Response response(Consultation record) {
        return new ConsultationDtos.Response(
                record.getId(), record.getAppointmentId(), decrypt(record.getDiagnosisSummaryEncrypted()),
                decrypt(record.getAdviceEncrypted()), decryptPrescriptions(record.getPrescriptionEncrypted()),
                decrypt(record.getConsultationNotesEncrypted()), record.getStartedAt(), record.getCompletedAt());
    }

    private String encodePrescriptions(List<ConsultationDtos.Medication> prescriptions) {
        try {
            return objectMapper.writeValueAsString(prescriptions);
        } catch (JsonProcessingException exception) {
            throw new IllegalArgumentException("Prescription details could not be saved.", exception);
        }
    }

    private List<ConsultationDtos.Medication> decryptPrescriptions(String encrypted) {
        String value = decrypt(encrypted);
        if (value == null || value.isBlank()) return List.of();
        try {
            return objectMapper.readValue(value, new TypeReference<>() { });
        } catch (JsonProcessingException ignored) {
            // Preserve compatibility with older records that stored one plain
            // prescription string before medication rows were introduced.
            return List.of(new ConsultationDtos.Medication(value, "", "", ""));
        }
    }

    private String decrypt(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return crypto.decrypt(value);
        } catch (IllegalArgumentException ignored) {
            // Old fictional seed rows may contain documented placeholders. Never expose ciphertext.
            return null;
        }
    }

    private boolean blank(String value) {
        return value == null || value.isBlank();
    }
}
