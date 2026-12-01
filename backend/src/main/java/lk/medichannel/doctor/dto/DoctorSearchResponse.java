package lk.medichannel.doctor.dto;

import lk.medichannel.session.dto.SessionResponse;

import java.util.List;

/** Public search result that keeps doctor matching and available slots together. */
public record DoctorSearchResponse(DoctorPublicResponse doctor, List<SessionResponse> sessions) { }
