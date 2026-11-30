package lk.medichannel.feedback;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Patient feedback endpoints; moderation remains restricted to managers. */
@RestController
@RequestMapping("/api/feedback")
@PreAuthorize("hasRole('CUSTOMER')")
public class FeedbackController {

    private final FeedbackService feedback;

    public FeedbackController(FeedbackService feedback) {
        this.feedback = feedback;
    }

    /** Returns the current patient's feedback history. */
    @GetMapping("/mine")
    public List<FeedbackDtos.Response> mine(@AuthenticationPrincipal CurrentUser actor) {
        return feedback.listMine(actor);
    }

    /** Submits feedback for one completed appointment. */
    @PostMapping("/appointments/{appointmentId}")
    public FeedbackDtos.Response submit(
            @Positive @PathVariable Long appointmentId,
            @Valid @RequestBody FeedbackDtos.SubmitRequest request,
            @AuthenticationPrincipal CurrentUser actor
    ) {
        return feedback.submit(appointmentId, request, actor);
    }
}
