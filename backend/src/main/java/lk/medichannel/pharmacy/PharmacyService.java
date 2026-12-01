package lk.medichannel.pharmacy;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.consultation.dto.ConsultationDtos;
import lk.medichannel.consultation.entity.Consultation;
import lk.medichannel.consultation.entity.Consultation.PrescriptionStatus;
import lk.medichannel.consultation.repository.ConsultationRepository;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Provides pharmacy-only access to the prescription queue and dispensing state. */
@Service
public class PharmacyService {
    private final ConsultationRepository consultations;
    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;
    private final ObjectMapper objectMapper;
    private final NotificationService notifications;

    public PharmacyService(ConsultationRepository consultations, AppointmentRepository appointments,
                           PatientRepository patients, UserRepository users, CryptoService crypto,
                           ObjectMapper objectMapper, NotificationService notifications) {
        this.consultations = consultations;
        this.appointments = appointments;
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
        this.objectMapper = objectMapper;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public List<PharmacyDtos.Prescription> list(CurrentUser actor) {
        requirePharmacy(actor);
        return consultations.findByPrescriptionStatusInOrderByCompletedAtDesc(List.of(PrescriptionStatus.PENDING, PrescriptionStatus.DISPENSED))
                .stream().map(this::response).toList();
    }

    @Transactional
    public PharmacyDtos.Prescription dispense(Long consultationId, CurrentUser actor) {
        requirePharmacy(actor);
        Consultation consultation = consultations.findById(consultationId)
                .orElseThrow(() -> new IllegalArgumentException("Prescription not found."));
        if (consultation.getPrescriptionStatus() != PrescriptionStatus.PENDING) {
            throw new IllegalStateException("This prescription is already dispensed or has no medication.");
        }
        consultation.setPrescriptionStatus(PrescriptionStatus.DISPENSED);
        consultation.setPrescriptionDispensedAt(java.time.Instant.now());
        consultation.setPrescriptionDispensedBy(actor.id());
        Consultation saved = consultations.save(consultation);
        notifications.clearForReference("PRESCRIPTION_READY", "CONSULTATION", saved.getId());
        return response(saved);
    }

    private void requirePharmacy(CurrentUser actor) {
        if (actor == null || actor.role() != lk.medichannel.user.UserRole.PHARMACY) {
            throw new AccessDeniedException("Only pharmacy staff may access prescriptions.");
        }
    }

    private PharmacyDtos.Prescription response(Consultation consultation) {
        Appointment appointment = appointments.findById(consultation.getAppointmentId())
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found."));
        Patient patient = patients.findById(appointment.getPatientId()).orElse(null);
        String patientName = patient == null ? "Patient #" + appointment.getPatientId() : users.findById(patient.getUserId())
                .map(User::getFullNameEncrypted).map(this::decrypt).orElse("Patient #" + appointment.getPatientId());
        List<ConsultationDtos.Medication> medications = decode(consultation.getPrescriptionEncrypted());
        return new PharmacyDtos.Prescription(consultation.getId(), consultation.getAppointmentId(), appointment.getPatientId(),
                patientName, medications, consultation.getPrescriptionStatus().name(), consultation.getCompletedAt(), consultation.getPrescriptionDispensedAt());
    }

    private List<ConsultationDtos.Medication> decode(String encrypted) {
        try {
            String value = encrypted == null ? null : crypto.decrypt(encrypted);
            if (value == null || value.isBlank()) return List.of();
            return objectMapper.readValue(value, new TypeReference<>() { });
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private String decrypt(String encrypted) {
        try { return crypto.decrypt(encrypted); } catch (RuntimeException ignored) { return "Unavailable"; }
    }
}
