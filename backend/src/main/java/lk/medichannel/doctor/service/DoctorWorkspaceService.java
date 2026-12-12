package lk.medichannel.doctor.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.doctor.dto.DoctorWorkspaceDtos;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import lk.medichannel.user.UserRole;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Builds the Doctor workspace from database records instead of browser demo data. */
@Service
@Transactional(readOnly = true)
public class DoctorWorkspaceService {
    private final DoctorRepository doctors;
    private final SessionRepository sessions;
    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;

    public DoctorWorkspaceService(DoctorRepository doctors, SessionRepository sessions,
                                  AppointmentRepository appointments, PatientRepository patients,
                                  UserRepository users, CryptoService crypto) {
        this.doctors = doctors;
        this.sessions = sessions;
        this.appointments = appointments;
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
    }

    public DoctorWorkspaceDtos.Overview overview(CurrentUser actor, LocalDate date) {
        Doctor doctor = doctor(actor);
        List<DoctorWorkspaceDtos.SessionView> views = sessionViews(doctor.getId(), date);
        int total = views.stream().mapToInt(view -> view.appointments().size()).sum();
        int waiting = views.stream().flatMap(view -> view.appointments().stream())
                .filter(item -> item.status() == Appointment.AppointmentStatus.BOOKED
                        || item.status() == Appointment.AppointmentStatus.ARRIVED).toList().size();
        int completed = views.stream().flatMap(view -> view.appointments().stream())
                .filter(item -> item.status() == Appointment.AppointmentStatus.COMPLETED).toList().size();
        int remaining = (int) views.stream().filter(view -> view.status() == Session.SessionStatus.SCHEDULED
                || view.status() == Session.SessionStatus.OPEN
                || view.status() == Session.SessionStatus.IN_PROGRESS).count();
        return new DoctorWorkspaceDtos.Overview(profile(doctor), date, total, waiting, completed, remaining, views);
    }

    public List<DoctorWorkspaceDtos.SessionView> sessions(CurrentUser actor, LocalDate date) {
        return sessionViews(doctor(actor).getId(), date);
    }

    public List<DoctorWorkspaceDtos.Patient> patients(CurrentUser actor, String search) {
        Doctor doctor = doctor(actor);
        String query = search == null ? "" : search.trim().toLowerCase();

        List<DoctorWorkspaceDtos.Patient> result = new ArrayList<>();

        List<Session> doctorSessions = sessions.findByDoctorId(doctor.getId());
        doctorSessions.sort(
                Comparator.comparing(Session::getSessionDate)
                        .reversed()
                        .thenComparing(
                                Session::getStartTime,
                                Comparator.reverseOrder()
                        )
        );

        // Keep every appointment as a separate row. A patient may have
        // multiple appointments, including both PHYSICAL and ONLINE sessions.
        for (Session session : doctorSessions) {
            List<Appointment> sessionAppointments =
                    appointments.findBySessionIdOrderByAppointmentNumberAsc(session.getId());

            for (Appointment appointment : sessionAppointments) {
                DoctorWorkspaceDtos.Patient patient = patientView(appointment, session);

                boolean matchesSearch = query.isBlank()
                        || patient.name().toLowerCase().contains(query)
                        || String.valueOf(patient.id()).contains(query)
                        || String.valueOf(patient.appointmentId()).contains(query);

                if (matchesSearch) {
                    result.add(patient);
                }
            }
        }

        return result;
    }

    private List<DoctorWorkspaceDtos.SessionView> sessionViews(Long doctorId, LocalDate date) {
        return sessions.findByDoctorIdAndSessionDate(doctorId, date).stream()
                .sorted(Comparator.comparing(Session::getStartTime))
                .map(this::sessionView)
                .toList();
    }

    private DoctorWorkspaceDtos.SessionView sessionView(Session session) {
        List<DoctorWorkspaceDtos.AppointmentView> items = new ArrayList<>();
        for (Appointment appointment : appointments.findBySessionIdOrderByAppointmentNumberAsc(session.getId())) {
            items.add(new DoctorWorkspaceDtos.AppointmentView(
                    appointment.getId(), appointment.getPatientId(), patientName(appointment.getPatientId()),
                    appointment.getAppointmentNumber(), session.getStartTime(), session.getSessionType(),
                    appointment.getAppointmentStatus(), appointment.getEstimatedAt(), decrypt(appointment.getReasonForVisitCiphertext())));
        }
        return new DoctorWorkspaceDtos.SessionView(session.getId(), session.getSessionDate(), session.getStartTime(),
                session.getEndTime(), session.getSessionType(), session.getStatus(), session.getMaxPatients(),
                session.getNowServingNumber(), session.getNextAppointmentNumber(), items);
    }

    private DoctorWorkspaceDtos.Patient patientView(Appointment appointment, Session session) {
        Patient patient = patients.findById(appointment.getPatientId())
                .orElseThrow(() -> new IllegalArgumentException("Patient not found for appointment."));
        return new DoctorWorkspaceDtos.Patient(patient.getId(), patientName(patient.getId()), age(patient),
                patient.getGender(), appointment.getId(), appointment.getAppointmentNumber(), session.getSessionDate(),
                session.getStartTime(), session.getSessionType(), appointment.getAppointmentStatus(),
                decrypt(appointment.getReasonForVisitCiphertext()));
    }

    private DoctorWorkspaceDtos.Profile profile(Doctor doctor) {
        return new DoctorWorkspaceDtos.Profile(doctor.getId(), doctor.getUserId(), userName(doctor.getUserId()),
                doctor.getSpecialisationId(), doctor.getSlmcNumber(), doctor.getQualifications(), doctor.getExperienceYears());
    }

    private String patientName(Long patientId) {
        Patient patient = patients.findById(patientId).orElse(null);
        return patient == null ? "Patient #" + patientId : userName(patient.getUserId());
    }

    private String userName(Long userId) {
        User user = users.findById(userId).orElse(null);
        if (user == null) return "User #" + userId;
        try { return crypto.decrypt(user.getFullNameEncrypted()); }
        catch (IllegalArgumentException ignored) { return "User #" + userId; }
    }

    private Integer age(Patient patient) {
        try {
            LocalDate birthDate = LocalDate.parse(crypto.decrypt(patient.getDateOfBirthEncrypted()));
            return Period.between(birthDate, LocalDate.now(ZoneOffset.UTC)).getYears();
        } catch (RuntimeException ignored) {
            return null;
        }
    }

    private String decrypt(String value) {
        try { return crypto.decrypt(value); }
        catch (RuntimeException ignored) { return null; }
    }

    private Doctor doctor(CurrentUser actor) {
        if (actor == null || actor.role() != UserRole.DOCTOR) {
            throw new AccessDeniedException("Only Doctors can access the Doctor workspace.");
        }
        return doctors.findByUserId(actor.id())
                .orElseThrow(() -> new AccessDeniedException("The account has no Doctor profile."));
    }
}
