
package lk.medichannel.manager.repository;

import lk.medichannel.manager.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ManagerPaymentRepository
        extends JpaRepository<Payment, Long> {

    Optional<Payment> findByAppointmentId(Long appointmentId);
}
