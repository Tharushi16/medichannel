
package lk.medichannel.pharmacy;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.audit.AuditService;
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
import lk.medichannel.user.UserRole;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class PharmacyService {

    private final ConsultationRepository consultations;
    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;
    private final ObjectMapper objectMapper;
    private final NotificationService notifications;
    private final AuditService audit;

    public PharmacyService(
            ConsultationRepository consultations,
            AppointmentRepository appointments,
            PatientRepository patients,
            UserRepository users,
            CryptoService crypto,
            ObjectMapper objectMapper,
            NotificationService notifications,
            AuditService audit
    ) {
        this.consultations = consultations;
        this.appointments = appointments;
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
        this.objectMapper = objectMapper;
        this.notifications = notifications;
        this.audit = audit;
    }

    // ==========================================
    // LIST PRESCRIPTIONS
    // ==========================================

    @Transactional(readOnly = true)
    public List<PharmacyDtos.Prescription> list(CurrentUser actor) {

        requirePharmacy(actor);

        return consultations
                .findByPrescriptionStatusInOrderByCompletedAtDesc(
                        List.of(
                                PrescriptionStatus.PENDING,
                                PrescriptionStatus.DISPENSED
                        )
                )
                .stream()
                .map(this::response)
                .toList();
    }

    // ==========================================
    // DISPENSE PRESCRIPTION
    // ==========================================

    @Transactional
    public PharmacyDtos.Prescription dispense(
            Long consultationId,
            CurrentUser actor,
            HttpServletRequest http
    ) {

        requirePharmacy(actor);

        Consultation consultation = consultations
                .findByIdForUpdate(consultationId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Prescription not found."
                        )
                );

        if (consultation.getPrescriptionStatus()
                != PrescriptionStatus.PENDING) {

            throw new IllegalStateException(
                    "This prescription is already dispensed or has no medication."
            );
        }

        if (consultation.getCompletedAt() == null) {
            throw new IllegalStateException(
                    "Only completed consultations can be dispensed."
            );
        }

        if (consultation.getPrescriptionEncrypted() == null
                || consultation.getPrescriptionEncrypted().isBlank()) {

            throw new IllegalStateException(
                    "This consultation does not contain a prescription."
            );
        }

        consultation.setPrescriptionStatus(
                PrescriptionStatus.DISPENSED
        );

        consultation.setPrescriptionDispensedAt(Instant.now());

        consultation.setPrescriptionDispensedBy(actor.id());

        Consultation saved = consultations.saveAndFlush(consultation);

        // Record which pharmacy user dispensed this prescription.
        audit.log(
                actor.id(),
                "PRESCRIPTION_DISPENSED",
                "CONSULTATION",
                saved.getId(),
                http
        );

        // Remove the corresponding ready-for-dispensing notification.
        notifications.clearForReference(
                "PRESCRIPTION_READY",
                "CONSULTATION",
                saved.getId()
        );

        return response(saved);
    }

    // ==========================================
    // ROLE VALIDATION
    // ==========================================

    private void requirePharmacy(CurrentUser actor) {

        if (actor == null || actor.role() != UserRole.PHARMACY) {

            throw new AccessDeniedException(
                    "Only pharmacy staff may access prescriptions."
            );
        }
    }

    // ==========================================
    // PHARMACY RESPONSE
    // Contains prescription information only.
    // ==========================================

    private PharmacyDtos.Prescription response(
            Consultation consultation
    ) {

        Appointment appointment = appointments
                .findById(consultation.getAppointmentId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Appointment not found."
                        )
                );

        Patient patient = patients
                .findById(appointment.getPatientId())
                .orElse(null);

        String patientName;

        if (patient == null) {

            patientName = "Patient #" + appointment.getPatientId();

        } else {

            patientName = users.findById(patient.getUserId())
                    .map(User::getFullNameEncrypted)
                    .map(this::decrypt)
                    .orElse(
                            "Patient #" + appointment.getPatientId()
                    );
        }

        List<ConsultationDtos.Medication> medications =
                decode(consultation.getPrescriptionEncrypted());

        return new PharmacyDtos.Prescription(
                consultation.getId(),
                consultation.getAppointmentId(),
                appointment.getPatientId(),
                patientName,
                medications,
                consultation.getPrescriptionStatus().name(),
                consultation.getCompletedAt(),
                consultation.getPrescriptionDispensedAt()
        );
    }

    // ==========================================
    // DECRYPT PRESCRIPTION
    // ==========================================

    private List<ConsultationDtos.Medication> decode(
            String encrypted
    ) {

        if (encrypted == null || encrypted.isBlank()) {
            return List.of();
        }

        try {

            String value = crypto.decrypt(encrypted);

            if (value == null || value.isBlank()) {
                return List.of();
            }

            return objectMapper.readValue(
                    value,
                    new TypeReference<
                            List<ConsultationDtos.Medication>
                            >() {
                    }
            );

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Prescription could not be decrypted. Contact the system administrator.",
                    exception
            );
        }
    }

    // ==========================================
    // DECRYPT PATIENT NAME
    // ==========================================

    private String decrypt(String encrypted) {

        try {

            return crypto.decrypt(encrypted);

        } catch (RuntimeException exception) {

            return "Unavailable";
        }
    }
}
