
package lk.medichannel.session.repository;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.entity.Session.SessionStatus;
import lk.medichannel.session.entity.Session.SessionType;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface SessionRepository extends JpaRepository<Session, Long> {

    List<Session> findByDoctorId(Long doctorId);

    List<Session> findBySessionDate(LocalDate sessionDate);

    List<Session> findByStatus(SessionStatus status);

    List<Session> findBySessionType(SessionType sessionType);

    List<Session> findByDoctorIdAndSessionDate(
            Long doctorId,
            LocalDate sessionDate
    );

    List<Session> findByRoomIdAndSessionDate(
            Long roomId,
            LocalDate sessionDate
    );

    List<Session> findByDoctorIdAndStatus(
            Long doctorId,
            SessionStatus status
    );

    // Lock session while processing queue operations
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM Session s WHERE s.id = :sessionId")
    Optional<Session> findByIdForUpdate(
            @Param("sessionId") Long sessionId
    );

    // Check doctor session overlap
    @Query("""
        SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END
        FROM Session s
        WHERE s.doctorId = :doctorId
        AND s.sessionDate = :sessionDate
        AND s.status <> :cancelledStatus
        AND (:excludeSessionId IS NULL OR s.id <> :excludeSessionId)
        AND s.startTime < :endTime
        AND s.endTime > :startTime
    """)
    boolean existsDoctorOverlappingSession(
            @Param("doctorId") Long doctorId,
            @Param("sessionDate") LocalDate sessionDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("cancelledStatus") SessionStatus cancelledStatus,
            @Param("excludeSessionId") Long excludeSessionId
    );

    // Check room session overlap
    @Query("""
        SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END
        FROM Session s
        WHERE s.roomId = :roomId
        AND s.sessionDate = :sessionDate
        AND s.status <> :cancelledStatus
        AND (:excludeSessionId IS NULL OR s.id <> :excludeSessionId)
        AND s.startTime < :endTime
        AND s.endTime > :startTime
    """)
    boolean existsRoomOverlappingSession(
            @Param("roomId") Long roomId,
            @Param("sessionDate") LocalDate sessionDate,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("cancelledStatus") SessionStatus cancelledStatus,
            @Param("excludeSessionId") Long excludeSessionId
    );

    // Retrieve available sessions for a doctor
    @Query("""
        SELECT s FROM Session s
        WHERE s.doctorId = :doctorId
        AND s.sessionDate = :sessionDate
        AND s.status IN :statuses
        ORDER BY s.startTime ASC
    """)
    List<Session> findAvailableSessionsByDoctor(
            @Param("doctorId") Long doctorId,
            @Param("sessionDate") LocalDate sessionDate,
            @Param("statuses") List<SessionStatus> statuses
    );

    List<Session> findBySessionDateBetween(
            LocalDate startDate,
            LocalDate endDate
    );

    boolean existsByDoctorIdAndStatusNot(
            Long doctorId,
            SessionStatus status
    );

    boolean existsByRoomIdAndStatusNot(
            Long roomId,
            SessionStatus status
    );
}
