package lk.medichannel.pharmacy;

import lk.medichannel.consultation.dto.ConsultationDtos;

import java.time.Instant;
import java.util.List;

public final class PharmacyDtos {
    private PharmacyDtos() { }

    public record Prescription(Long consultationId, Long appointmentId, Long patientId,
                               String patientName, List<ConsultationDtos.Medication> medications,
                               String status, Instant completedAt, Instant dispensedAt) { }
}
