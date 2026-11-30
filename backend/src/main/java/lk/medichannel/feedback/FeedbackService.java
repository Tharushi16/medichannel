package lk.medichannel.feedback;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.manager.entity.Feedback;
import lk.medichannel.manager.repository.FeedbackRepository;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/** Enforces the one-feedback-per-completed-appointment rule for patients. */
@Service
@Transactional
public class FeedbackService {

    private final FeedbackRepository feedback;
    private final AppointmentRepository appointments;
    private final PatientRepository patients;

    public FeedbackService(FeedbackRepository feedback, AppointmentRepository appointments, PatientRepository patients) {
        this.feedback = feedback;
        this.appointments = appointments;
        this.patients = patients;
    }

    /** Lists feedback authored by the authenticated patient, newest first. */
    @Transactional(readOnly = true)
    public List<FeedbackDtos.Response> listMine(CurrentUser actor) {
        Long patientId = ownPatient(actor).getId();
        return feedback.findAll().stream()
                .filter(item -> item.getPatientId().equals(patientId))
                .sorted(Comparator.comparing(Feedback::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toResponse)
                .toList();
    }

    /** Creates feedback only when the appointment belongs to the patient and is completed. */
    public FeedbackDtos.Response submit(
            Long appointmentId,
            FeedbackDtos.SubmitRequest request,
            CurrentUser actor
    ) {
        Long patientId = ownPatient(actor).getId();
        Appointment appointment = appointments.findById(appointmentId)
                .orElseThrow(() -> new IllegalArgumentException("Appointment not found."));

        if (!appointment.getPatientId().equals(patientId)) {
            throw new AccessDeniedException("You are not allowed to review this appointment.");
        }
        if (appointment.getAppointmentStatus() != Appointment.AppointmentStatus.COMPLETED) {
            throw new IllegalStateException("Only completed appointments can receive feedback.");
        }
        if (feedback.existsByAppointmentId(appointmentId)) {
            throw new IllegalStateException("Feedback has already been submitted for this appointment.");
        }

        Feedback item = new Feedback();
        item.setAppointmentId(appointmentId);
        item.setPatientId(patientId);
        item.setRating(request.rating());
        item.setComment(request.comment().trim());
        item.setApproved(false);
        item.setHidden(false);
        return toResponse(feedback.saveAndFlush(item));
    }

    /** Resolves the patient profile from the authenticated user instead of trusting a request body ID. */
    private Patient ownPatient(CurrentUser actor) {
        if (actor == null) {
            throw new AccessDeniedException("Authenticated user is required.");
        }
        return patients.findByUserId(actor.id())
                .orElseThrow(() -> new AccessDeniedException("The authenticated account has no patient profile."));
    }

    /** Maps only patient-safe feedback fields into the API response. */
    private FeedbackDtos.Response toResponse(Feedback item) {
        return new FeedbackDtos.Response(item.getId(), item.getAppointmentId(), item.getRating(), item.getComment(),
                item.isApproved(), item.isHidden(), item.getCreatedAt());
    }
}
