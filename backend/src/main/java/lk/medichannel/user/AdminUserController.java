
package lk.medichannel.user;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import lk.medichannel.audit.AuditLogRepository;
import lk.medichannel.audit.AuditService;
import lk.medichannel.audit.AuditLog;
import lk.medichannel.auth.AuthDtos;
import lk.medichannel.auth.AuthService;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.repository.SpecialisationRepository;
import lk.medichannel.security.CurrentUser;

import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
@Validated
public class AdminUserController {

    private final UserRepository users;
    private final CryptoService crypto;
    private final PasswordEncoder passwords;
    private final AuditService audit;
    private final AuthService auth;
    private final AuditLogRepository auditLogs;
    private final DoctorRepository doctors;
    private final SpecialisationRepository specialisations;

    public AdminUserController(
            UserRepository users,
            CryptoService crypto,
            PasswordEncoder passwords,
            AuditService audit,
            AuthService auth,
            AuditLogRepository auditLogs,
            DoctorRepository doctors,
            SpecialisationRepository specialisations
    ) {
        this.users = users;
        this.crypto = crypto;
        this.passwords = passwords;
        this.audit = audit;
        this.auth = auth;
        this.auditLogs = auditLogs;
        this.doctors = doctors;
        this.specialisations = specialisations;
    }

    public record CreateStaffRequest(

            @NotBlank
            @Size(max = 150)
            String fullName,

            @NotBlank
            @Email
            @Size(max = 254)
            String email,

            @NotBlank
            @Size(min = 8, max = 72)
            @Pattern(
                    regexp = "^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z0-9]).+$"
            )
            String temporaryPassword,

            @NotNull
            UserRole role

    ) {
    }

    public record ResetPasswordRequest(

            @NotBlank
            @Size(min = 8, max = 72)
            @Pattern(
                    regexp = "^(?=.*[A-Za-z])(?=.*\\d)(?=.*[^A-Za-z0-9]).+$"
            )
            String temporaryPassword

    ) {
    }

    // ==========================================
    // CREATE STAFF ACCOUNT
    // ==========================================

    @PostMapping("/users")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public AuthDtos.UserResponse create(
            @AuthenticationPrincipal CurrentUser actor,
            @Valid @RequestBody CreateStaffRequest request,
            HttpServletRequest http
    ) {

        if (request.role() != UserRole.DOCTOR
                && request.role() != UserRole.MANAGER
                && request.role() != UserRole.CASHIER
                && request.role() != UserRole.PHARMACY) {

            throw new IllegalArgumentException(
                    "Only DOCTOR, MANAGER, CASHIER or PHARMACY accounts can be created"
            );
        }

        String email = request.email()
                .trim()
                .toLowerCase();

        String emailHash = crypto.hmac(email);

        if (users.findByEmailLookupHash(emailHash).isPresent()) {
            throw new IllegalArgumentException(
                    "An account already exists for that email"
            );
        }

        User user = new User();

        user.setFullNameEncrypted(
                crypto.encrypt(request.fullName().trim())
        );

        user.setEmailCiphertext(
                crypto.encrypt(email)
        );

        user.setEmailLookupHash(emailHash);

        user.setPasswordHash(
                passwords.encode(request.temporaryPassword())
        );

        user.setRole(request.role());
        user.setActive(true);
        user.setPasswordChangeRequired(true);
        user.setFailedLoginAttempts(0);

        users.saveAndFlush(user);

        if (request.role() == UserRole.DOCTOR) {

            Specialisation defaultSpecialisation =
                    specialisations.findAll().stream()
                            .filter(Specialisation::isActive)
                            .findFirst()
                            .orElseThrow(() ->
                                    new IllegalStateException(
                                            "Create an active specialisation before creating a Doctor account."
                                    )
                            );

            Doctor doctor = new Doctor();

            doctor.setUserId(user.getId());
            doctor.setSpecialisationId(
                    defaultSpecialisation.getId()
            );
            doctor.setSlmcNumber(
                    "PENDING-" + user.getId()
            );
            doctor.setQualifications(
                    "Profile pending manager setup"
            );
            doctor.setExperienceYears(0);
            doctor.setConsultationFee(BigDecimal.ZERO);
            doctor.setBio(
                    "Doctor profile pending manager setup."
            );

            doctors.saveAndFlush(doctor);
        }

        audit.log(
                actor.id(),
                "STAFF_ACCOUNT_CREATED",
                "USER",
                user.getId(),
                http
        );

        return auth.toResponse(user);
    }

    // ==========================================
    // LIST USERS
    // ==========================================

    @GetMapping("/users")
    public Page<AuthDtos.UserResponse> list(
            @RequestParam(defaultValue = "0")
            @Min(0) int page,

            @RequestParam(defaultValue = "25")
            @Min(1) @Max(100) int size,

            @RequestParam(required = false)
            UserRole role,

            @RequestParam(required = false)
            Boolean active,

            @RequestParam(required = false)
            @Size(max = 254)
            String search
    ) {

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("createdAt").descending()
        );

        Long idSearch = null;
        String emailHash = null;

        if (search != null && !search.isBlank()) {
            String value = search.trim();

            // Personal names and email addresses are encrypted at rest.
            // Search by exact email HMAC or account ID; do not scan/decrypt
            // every user's private fields to implement substring search.
            if (value.matches("\\d+")) {
                try {
                    idSearch = Long.valueOf(value);
                } catch (NumberFormatException ignored) {
                    idSearch = -1L;
                }
            } else if (value.contains("@")) {
                emailHash = crypto.hmac(value.toLowerCase().trim());
            } else {
                return Page.empty(pageable);
            }
        }

        Page<User> result = users.searchForAdmin(
                role,
                active,
                idSearch,
                emailHash,
                pageable
        );

        return result.map(auth::toResponse);
    }

    // ==========================================
    // ACTIVATE / DEACTIVATE ACCOUNT
    // ==========================================

    @PatchMapping("/users/{id}/active")
    @Transactional
    public AuthDtos.UserResponse active(
            @AuthenticationPrincipal CurrentUser actor,

            @Positive
            @PathVariable Long id,

            @RequestParam boolean value,

            HttpServletRequest http
    ) {

        if (actor.id().equals(id) && !value) {
            throw new IllegalArgumentException(
                    "You cannot deactivate your own account"
            );
        }

        User user = users.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Account not found"
                        )
                );

        // Invalidate existing tokens only when the status changes.
        if (user.isActive() != value) {

            user.setActive(value);

            user.incrementTokenVersion();

            audit.log(
                    actor.id(),
                    value
                            ? "ACCOUNT_ACTIVATED"
                            : "ACCOUNT_DEACTIVATED",
                    "USER",
                    id,
                    http
            );
        }

        return auth.toResponse(user);
    }

    // ==========================================
    // RESET STAFF PASSWORD
    // ==========================================

    @PostMapping("/users/{id}/reset-password")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(
            @AuthenticationPrincipal CurrentUser actor,

            @Positive
            @PathVariable Long id,

            @Valid
            @RequestBody ResetPasswordRequest request,

            HttpServletRequest http
    ) {

        User user = users.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Account not found"
                        )
                );

        if (user.getRole() == UserRole.ADMIN
                || user.getRole() == UserRole.CUSTOMER) {
            throw new IllegalArgumentException(
                    "This endpoint can reset staff passwords only"
            );
        }

        user.setPasswordHash(
                passwords.encode(request.temporaryPassword())
        );

        user.setPasswordChangeRequired(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);

        // Invalidate all existing access and WebSocket tokens.
        user.incrementTokenVersion();

        audit.log(
                actor.id(),
                "PASSWORD_RESET",
                "USER",
                id,
                http
        );
    }

    // ==========================================
    // AUDIT LOGS
    // ==========================================

    @GetMapping("/audit-logs")
    public Page<AuditLog> audit(
            @RequestParam(defaultValue = "0")
            @Min(0) int page,

            @RequestParam(defaultValue = "50")
            @Min(1) @Max(100) int size,

            @RequestParam(required = false)
            String search
    ) {

        Pageable pageable = PageRequest.of(
                page,
                size,
                Sort.by("createdAt").descending()
        );

        return search == null || search.isBlank()
                ? auditLogs.findAll(pageable)
                : auditLogs.search(search.trim(), pageable);
    }
}
