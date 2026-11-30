package lk.medichannel.feedback;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/** API models for patient feedback and manager-safe feedback display. */
public final class FeedbackDtos {

    private FeedbackDtos() {
    }

    public record SubmitRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @NotBlank @Size(max = 2000) String comment
    ) {
    }

    public record Response(
            Long id,
            Long appointmentId,
            Integer rating,
            String comment,
            boolean approved,
            boolean hidden,
            Instant createdAt
    ) {
    }
}
