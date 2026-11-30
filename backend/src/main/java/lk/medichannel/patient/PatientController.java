package lk.medichannel.patient;

import jakarta.validation.Valid;
import lk.medichannel.patient.dto.PatientDtos;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Patient-owned profile endpoints used by the real patient portal. */
@RestController
@RequestMapping("/api/patients/me")
@PreAuthorize("hasRole('CUSTOMER')")
public class PatientController {

    private final PatientService patients;

    public PatientController(PatientService patients) {
        this.patients = patients;
    }

    /** Reads the authenticated patient's profile without accepting a patient ID from the browser. */
    @GetMapping
    public PatientDtos.ProfileResponse get(@AuthenticationPrincipal CurrentUser actor) {
        return patients.getProfile(actor);
    }

    /** Saves editable contact fields for the authenticated patient's own profile. */
    @PutMapping
    public PatientDtos.ProfileResponse update(
            @Valid @RequestBody PatientDtos.ProfileUpdateRequest request,
            @AuthenticationPrincipal CurrentUser actor
    ) {
        return patients.updateProfile(request, actor);
    }
}
