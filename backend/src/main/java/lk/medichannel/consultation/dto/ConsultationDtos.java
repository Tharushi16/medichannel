package lk.medichannel.consultation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class ConsultationDtos {
    private ConsultationDtos() { }

    public record SaveRequest(
            @Size(max = 5000) String diagnosisSummary,
            @Size(max = 10000) String advice,
            @Size(max = 10000) String prescription,
            @Size(max = 20000) String consultationNotes,
            boolean complete
    ) { }

    public record Response(
            Long id,
            Long appointmentId,
            String diagnosisSummary,
            String advice,
            String prescription,
            String consultationNotes,
            Instant startedAt,
            Instant completedAt
    ) { }
}
