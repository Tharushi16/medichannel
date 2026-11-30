package lk.medichannel.doctor.dto;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.session.entity.Session;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class DoctorWorkspaceDtos {
    private DoctorWorkspaceDtos() { }

    public record Profile(Long id, Long userId, String fullName, Long specialisationId,
                          String slmcNumber, String qualifications, Integer experienceYears) { }

    public record Patient(Long id, String name, Integer age, String gender,
                          Long appointmentId, Integer appointmentNumber,
                          LocalDate sessionDate, LocalTime appointmentTime,
                          Session.SessionType sessionType,
                          Appointment.AppointmentStatus status, String reasonForVisit) { }

    public record AppointmentView(Long id, Long patientId, String patientName,
                                  Integer appointmentNumber, LocalTime appointmentTime,
                                  Session.SessionType sessionType,
                                  Appointment.AppointmentStatus status,
                                  Instant estimatedAt, String reasonForVisit) { }

    public record SessionView(Long id, LocalDate sessionDate, LocalTime startTime,
                              LocalTime endTime, Session.SessionType sessionType,
                              Session.SessionStatus status, Integer maxPatients,
                              Integer nowServingNumber, Integer nextAppointmentNumber,
                              List<AppointmentView> appointments) { }

    public record Overview(Profile profile, LocalDate date, int totalPatients,
                           int waitingPatients, int completedPatients,
                           int remainingSessions, List<SessionView> sessions) { }
}
