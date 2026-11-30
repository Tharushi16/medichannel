package lk.medichannel.manager.repository;

import lk.medichannel.manager.entity.Feedback;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedbackRepository extends JpaRepository<Feedback, Long> {

    boolean existsByAppointmentId(Long appointmentId);
}
