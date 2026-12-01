package lk.medichannel.fixture;

import lk.medichannel.appointment.dto.AppointmentRequest;
import lk.medichannel.appointment.dto.AppointmentResponse;
import lk.medichannel.appointment.service.AppointmentService;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.dto.SessionRequest;
import lk.medichannel.session.dto.SessionResponse;
import lk.medichannel.session.service.SessionService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Local-only fixture endpoints used by the API seeder to create past records. */
@RestController
@RequestMapping("/api/local-fixtures")
@PreAuthorize("hasRole('MANAGER')")
public class LocalFixtureController {
    private final SessionService sessions;
    private final AppointmentService appointments;
    private final boolean enabled;

    public LocalFixtureController(SessionService sessions, AppointmentService appointments,
                                  @Value("${app.local-fixtures-enabled:false}") boolean enabled) {
        this.sessions = sessions;
        this.appointments = appointments;
        this.enabled = enabled;
    }

    @PostMapping("/sessions")
    public SessionResponse createSession(@RequestBody SessionRequest request) {
        requireEnabled();
        return sessions.createHistoricalFixture(request);
    }

    @PostMapping("/appointments")
    public AppointmentResponse createAppointment(@RequestBody AppointmentRequest request,
                                                 @AuthenticationPrincipal CurrentUser actor) {
        requireEnabled();
        return appointments.createHistoricalFixture(request, actor);
    }

    private void requireEnabled() {
        if (!enabled) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Local fixtures are disabled.");
    }
}
