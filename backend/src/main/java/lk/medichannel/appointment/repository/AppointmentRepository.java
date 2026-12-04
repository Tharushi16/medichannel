
package lk.medichannel.appointment.repository;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientId(Long patientId);

    List<Appointment> findBySessionId(Long sessionId);

    List<Appointment> findByAppointmentStatus(
            AppointmentStatus appointmentStatus
    );

    List<Appointment> findByPatientIdOrderByBookedAtDesc(
            Long patientId
    );

    List<Appointment> findBySessionIdAndAppointmentStatus(
            Long sessionId,
            AppointmentStatus appointmentStatus
    );

    List<Appointment> findBySessionIdAndAppointmentStatusOrderByAppointmentNumberAsc(
            Long sessionId,
            AppointmentStatus appointmentStatus
    );

    List<Appointment> findBySessionIdAndAppointmentStatusInOrderByAppointmentNumberAsc(
            Long sessionId,
            List<AppointmentStatus> statuses
    );

    boolean existsBySessionIdAndPatientIdAndAppointmentStatusIn(
            Long sessionId,
            Long patientId,
            List<AppointmentStatus> statuses
    );

    long countBySessionIdAndAppointmentStatusIn(
            Long sessionId,
            List<AppointmentStatus> statuses
    );

    List<Appointment> findBySessionIdOrderByAppointmentNumberAsc(Long sessionId);

    // Count real appointments for the Manager dashboard by the session's
    // Colombo date, excluding cancelled bookings from today's workload.
    @Query(value = """
            SELECT COUNT(*)
            FROM appointments a
            JOIN sessions s ON s.id = a.session_id
            WHERE s.session_date = :sessionDate
              AND a.appointment_status <> 'CANCELLED'
            """, nativeQuery = true)
    long countForSessionDate(@Param("sessionDate") LocalDate sessionDate);
}

