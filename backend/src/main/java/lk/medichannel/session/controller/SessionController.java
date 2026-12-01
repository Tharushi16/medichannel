
package lk.medichannel.session.controller;

import jakarta.servlet.http.HttpServletRequest;
import lk.medichannel.session.dto.SessionRequest;
import lk.medichannel.session.dto.SessionResponse;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.service.SessionService;
import lk.medichannel.security.CurrentUser;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
@Validated
public class SessionController {

    private final SessionService sessionService;

    public SessionController(SessionService sessionService) {
        this.sessionService = sessionService;
    }

    // 1. Create a new session
    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> createSession(
            @Valid @RequestBody SessionRequest request) {

        SessionResponse response =
                sessionService.createSession(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // 2. Retrieve all sessions
    @GetMapping
    public ResponseEntity<List<SessionResponse>> getAllSessions() {

        return ResponseEntity.ok(
                sessionService.getAllSessions()
        );
    }

    // 3. Retrieve session by ID
    @GetMapping("/{id}")
    public ResponseEntity<SessionResponse> getSessionById(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(
                sessionService.getSessionById(id)
        );
    }

    // 4. Update an existing session
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> updateSession(
            @Positive @PathVariable Long id,
            @Valid @RequestBody SessionRequest request) {

        return ResponseEntity.ok(
                sessionService.updateSession(id, request)
        );
    }

    // 5. Open session
    @PatchMapping("/{id}/open")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> openSession(
            @Positive @PathVariable Long id) {

        return ResponseEntity.ok(
                sessionService.openSession(id)
        );
    }

    // 6. Close session
    @PatchMapping("/{id}/close")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> closeSession(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                sessionService.closeSession(id, actor)
        );
    }

    // Start a consultation session. Only the assigned doctor or management
    // may move a session from OPEN to IN_PROGRESS.
    @PatchMapping("/{id}/start")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> startSession(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(sessionService.startSession(id, actor));
    }

    // Advance the persisted queue counter for the assigned session.
    @PatchMapping("/{id}/next")
    @PreAuthorize("hasAnyRole('DOCTOR', 'MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> callNextPatient(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(sessionService.callNextPatient(id, actor));
    }

    // 7. Delay session
    @PatchMapping("/{id}/delay")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> delaySession(
            @Positive @PathVariable Long id,
            @RequestParam @Positive Integer additionalDelayMinutes,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest http) {

        return ResponseEntity.ok(
                sessionService.delaySession(
                        id,
                        additionalDelayMinutes,
                        actor,
                        http
                )
        );
    }

    // 8. Cancel session
    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
    public ResponseEntity<SessionResponse> cancelSession(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest http) {

        return ResponseEntity.ok(
                sessionService.cancelSession(id, actor, http)
        );
    }

    // 9. Check doctor and room availability
    @GetMapping("/availability")
    public ResponseEntity<Map<String, Boolean>> checkAvailability(

            @RequestParam @Positive Long doctorId,

            @RequestParam(required = false) @Positive Long roomId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate sessionDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.TIME)
            LocalTime startTime,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.TIME)
            LocalTime endTime,

            @RequestParam Session.SessionType sessionType) {

        return ResponseEntity.ok(
                sessionService.checkAvailability(
                        doctorId,
                        roomId,
                        sessionDate,
                        startTime,
                        endTime,
                        sessionType
                )
        );
    }
}

