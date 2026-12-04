package lk.medichannel.security;

import io.jsonwebtoken.JwtException;
import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.consultation.entity.Consultation;
import lk.medichannel.consultation.repository.ConsultationRepository;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.patient.Patient;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import lk.medichannel.user.UserRole;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

/** Authenticates STOMP CONNECT and protects every subscribed session by identity. */
@Component
public class JwtChannelInterceptor implements ChannelInterceptor {
    private final JwtService jwt;
    private final UserRepository users;
    private final SessionRepository sessions;
    private final AppointmentRepository appointments;
    private final ConsultationRepository consultations;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public JwtChannelInterceptor(JwtService jwt, UserRepository users,
                                 SessionRepository sessions,
                                 AppointmentRepository appointments,
                                 ConsultationRepository consultations,
                                 PatientRepository patients,
                                 DoctorRepository doctors) {
        this.jwt = jwt;
        this.users = users;
        this.sessions = sessions;
        this.appointments = appointments;
        this.consultations = consultations;
        this.patients = patients;
        this.doctors = doctors;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authorization = accessor.getFirstNativeHeader("Authorization");
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                throw new IllegalArgumentException("Authenticated WebSocket connection is required.");
            }
            try {
                JwtService.JwtPayload payload = jwt.parse(authorization.substring(7));
                User user = users.findById(payload.userId())
                        .filter(User::isActive)
                        .orElseThrow(() -> new IllegalArgumentException("Inactive account."));
                if (user.getRole() != payload.role()) throw new IllegalArgumentException("Invalid account role.");
                CurrentUser principal = new CurrentUser(user.getId(), user.getRole());
                accessor.setUser(new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))));
            } catch (JwtException | IllegalArgumentException exception) {
                throw new IllegalArgumentException("Invalid WebSocket authentication.", exception);
            }
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
            if (!(accessor.getUser() instanceof UsernamePasswordAuthenticationToken token)
                    || !(token.getPrincipal() instanceof CurrentUser actor)
                    || !isAllowedDestination(actor, accessor.getDestination())) {
                throw new IllegalArgumentException("You are not allowed to subscribe to this WebSocket destination.");
            }
        }
        return message;
    }

    /** Authorizes every private topic instead of trusting the destination string from the browser. */
    private boolean isAllowedDestination(CurrentUser actor, String destination) {
        if (destination == null) return false;
        if (destination.equals("/user/queue/notifications")) return true;
        if (destination.startsWith("/topic/queue/")) {
            return sessionAccess(actor, destination.substring("/topic/queue/".length()), true);
        }
        if (destination.startsWith("/topic/sessions/")) {
            return sessionAccess(actor, destination.substring("/topic/sessions/".length()), false);
        }
        if (destination.startsWith("/topic/consultations/")) {
            return consultationAccess(actor, destination.substring("/topic/consultations/".length()));
        }
        return false;
    }

    private boolean sessionAccess(CurrentUser actor, String rawId, boolean patientMayAccess) {
        try {
            Long sessionId = Long.valueOf(rawId);
            Session session = sessions.findById(sessionId).orElse(null);
            if (session == null) return false;
            if (actor.role() == UserRole.ADMIN || actor.role() == UserRole.MANAGER) return true;
            if (actor.role() == UserRole.DOCTOR) {
                return doctors.findByUserId(actor.id())
                        .map(Doctor::getId)
                        .map(session.getDoctorId()::equals)
                        .orElse(false);
            }
            if (patientMayAccess && actor.role() == UserRole.CUSTOMER) {
                Optional<Patient> patient = patients.findByUserId(actor.id());
                return patient.isPresent() && appointments.findBySessionId(sessionId).stream()
                        .anyMatch(item -> item.getPatientId().equals(patient.get().getId())
                                && item.getAppointmentStatus() != Appointment.AppointmentStatus.CANCELLED
                                && item.getAppointmentStatus() != Appointment.AppointmentStatus.NO_SHOW);
            }
        } catch (NumberFormatException ignored) { }
        return false;
    }

    private boolean consultationAccess(CurrentUser actor, String rawId) {
        try {
            Long consultationId = Long.valueOf(rawId);
            Consultation consultation = consultations.findById(consultationId).orElse(null);
            if (consultation == null) return false;
            Appointment appointment = appointments.findById(consultation.getAppointmentId()).orElse(null);
            if (appointment == null) return false;
            if (actor.role() == UserRole.CUSTOMER) {
                return patients.findByUserId(actor.id()).map(patient -> patient.getId().equals(appointment.getPatientId())).orElse(false);
            }
            if (actor.role() == UserRole.DOCTOR) {
                return sessions.findById(appointment.getSessionId())
                        .flatMap(session -> doctors.findById(session.getDoctorId()))
                        .map(doctor -> doctor.getUserId().equals(actor.id()))
                        .orElse(false);
            }
        } catch (NumberFormatException ignored) { }
        return false;
    }
}
