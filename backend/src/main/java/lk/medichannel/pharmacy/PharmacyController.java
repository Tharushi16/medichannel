
package lk.medichannel.pharmacy;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.constraints.Positive;

import lk.medichannel.security.CurrentUser;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/pharmacy")
@PreAuthorize("hasRole('PHARMACY')")
public class PharmacyController {

    private final PharmacyService pharmacy;

    public PharmacyController(PharmacyService pharmacy) {
        this.pharmacy = pharmacy;
    }

    // ==========================================
    // LIST PRESCRIPTIONS
    // ==========================================

    @GetMapping("/prescriptions")
    public List<PharmacyDtos.Prescription> prescriptions(
            @AuthenticationPrincipal CurrentUser actor
    ) {

        return pharmacy.list(actor);
    }

    // ==========================================
    // DISPENSE PRESCRIPTION
    // ==========================================

    @PatchMapping("/prescriptions/{id}/dispense")
    public PharmacyDtos.Prescription dispense(
            @Positive @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor,
            HttpServletRequest request
    ) {

        return pharmacy.dispense(
                id,
                actor,
                request
        );
    }
}
