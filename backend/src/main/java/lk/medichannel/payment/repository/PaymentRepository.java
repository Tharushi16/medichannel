
package lk.medichannel.payment.repository;

import lk.medichannel.payment.entity.Payment;
import lk.medichannel.payment.entity.Payment.PaymentStatus;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    // Find payment by appointment ID
    Optional<Payment> findByAppointmentId(Long appointmentId);

    // Check whether an appointment already has a payment
    boolean existsByAppointmentId(Long appointmentId);

    // Retrieve payments by status (PENDING / PAID)
    List<Payment> findByPaymentStatus(PaymentStatus paymentStatus);

    // Retrieve all payments ordered by latest created date
    List<Payment> findAllByOrderByCreatedAtDesc();

    // Retrieve payments by status ordered by latest created date
    List<Payment> findByPaymentStatusOrderByCreatedAtDesc(
            PaymentStatus paymentStatus
    );

    // Retrieve payments within a date range
    List<Payment> findByCreatedAtBetweenOrderByCreatedAtDesc(
            Instant startDate,
            Instant endDate
    );

    // Calculate total revenue for a given period
    // Only PAID payments are included
    @Query("""
            SELECT COALESCE(SUM(p.amount), 0)
            FROM Payment p
            WHERE p.paymentStatus = :status
              AND p.paidAt >= :startDate
              AND p.paidAt < :endDate
            """)
    BigDecimal calculateRevenueBetween(
            @Param("status") PaymentStatus status,
            @Param("startDate") Instant startDate,
            @Param("endDate") Instant endDate
    );

    // Calculate total revenue from all paid payments
    @Query("""
            SELECT COALESCE(SUM(p.amount), 0)
            FROM Payment p
            WHERE p.paymentStatus = 'PAID'
            """)
    BigDecimal calculateTotalRevenue();

    // Count payments by status
    long countByPaymentStatus(PaymentStatus paymentStatus);
}
