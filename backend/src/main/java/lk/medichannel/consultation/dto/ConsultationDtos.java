package lk.medichannel.consultation.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class ConsultationDtos {
    private ConsultationDtos() { }

    public record Medication(
            @NotBlank @Size(max = 500) String name,
            @NotBlank @Size(max = 200) String dosage,
            @NotBlank @Size(max = 200) String frequency,
            @NotBlank @Size(max = 200) String duration
    ) { }

    public record SaveRequest(
            @Size(max = 5000) String diagnosisSummary,
            @Size(max = 10000) String advice,
            // Cascade validation to each medication without a type-use
            // annotation. The latter can be duplicated on record accessors by
            // the compiler and causes runtime AnnotationFormatError failures.
            @Valid @Size(max = 20) List<Medication> prescriptions,
            @Size(max = 20000) String consultationNotes,
            boolean complete
    ) { }

    public record Response(
            Long id,
            Long appointmentId,
            String diagnosisSummary,
            String advice,
            List<Medication> prescriptions,
            String consultationNotes,
            Instant startedAt,
            Instant completedAt
    ) { }
}
