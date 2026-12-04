package lk.medichannel.consultation.repository;

import lk.medichannel.consultation.entity.Consultation;
import lk.medichannel.consultation.entity.Consultation.PrescriptionStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ConsultationRepository extends JpaRepository<Consultation, Long> {
    Optional<Consultation> findByAppointmentId(Long appointmentId);
    List<Consultation> findByPrescriptionStatusInOrderByCompletedAtDesc(List<PrescriptionStatus> statuses);
}
