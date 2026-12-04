package lk.medichannel.doctor.dto;

import java.math.BigDecimal;

/** Public doctor profile used by patient search and appointment booking. */
public record DoctorPublicResponse(
        Long id,
        String fullName,
        Long specialisationId,
        String specialisationName,
        String qualifications,
        Integer experienceYears,
        BigDecimal consultationFee,
        String bio
) {
}
