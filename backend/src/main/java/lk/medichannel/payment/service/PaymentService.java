
package lk.medichannel.payment.service;

import lk.medichannel.appointment.entity.Appointment;
import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.exception.DuplicateResourceException;
import lk.medichannel.exception.ResourceNotFoundException;
import lk.medichannel.payment.dto.PaymentRequest;
import lk.medichannel.payment.dto.PaymentResponse;
import lk.medichannel.payment.entity.Payment;
import lk.medichannel.payment.entity.Payment.PaymentStatus;
import lk.medichannel.payment.repository.PaymentRepository;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.repository.SessionRepository;
import lk.medichannel.user.UserRole;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Service
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final AppointmentRepository appointmentRepository;
    private final SessionRepository sessionRepository;

    public PaymentService(
            PaymentRepository paymentRepository,
            AppointmentRepository appointmentRepository,
            SessionRepository sessionRepository) {

        this.paymentRepository = paymentRepository;
        this.appointmentRepository = appointmentRepository;
        this.sessionRepository = sessionRepository;
    }

    // 1. CREATE PAYMENT
    @Transactional
    public PaymentResponse createPayment(
            PaymentRequest request,
            CurrentUser actor) {

        requireStaffRole(actor);

        if (request == null || request.getAppointmentId() == null) {
            throw new IllegalArgumentException(
                    "Appointment ID is required");
        }

        if (request.getPaymentMethod() == null) {
            throw new IllegalArgumentException(
                    "Payment method is required");
        }

        Appointment appointment =
                appointmentRepository.findById(request.getAppointmentId())
                        .orElseThrow(() -> new ResourceNotFoundException(
                                "Appointment not found with ID: "
                                        + request.getAppointmentId()));

        if (appointment.getAppointmentStatus()
                == Appointment.AppointmentStatus.CANCELLED
                || appointment.getAppointmentStatus()
                == Appointment.AppointmentStatus.NO_SHOW) {

            throw new IllegalStateException(
                    "Cannot make payment for cancelled or no-show appointments");
        }

        if (appointment.getPaymentStatus()
                == Appointment.PaymentStatus.PAID) {

            throw new DuplicateResourceException(
                    "This appointment has already been paid");
        }

        if (paymentRepository.existsByAppointmentId(
                appointment.getId())) {

            throw new DuplicateResourceException(
                    "Payment record already exists for this appointment");
        }

        Session session = sessionRepository.findById(
                        appointment.getSessionId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Session not found with ID: "
                                + appointment.getSessionId()));

        if (session.getConsultationFee() == null
                || session.getConsultationFee().signum() < 0) {

            throw new IllegalStateException(
                    "Invalid consultation fee");
        }

        Payment payment = new Payment();

        payment.setAppointmentId(appointment.getId());
        payment.setAmount(session.getConsultationFee());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setPaymentStatus(PaymentStatus.PAID);
        payment.setPaidAt(Instant.now());
        payment.setRecordedBy(actor.id());

        Payment savedPayment =
                paymentRepository.saveAndFlush(payment);

        appointment.setPaymentStatus(
                Appointment.PaymentStatus.PAID);

        appointment.setPaymentMethod(
                Appointment.PaymentMethod.valueOf(
                        request.getPaymentMethod().name()
                )
        );

        appointmentRepository.save(appointment);

        return convertToResponse(savedPayment);
    }

    // 2. GET PAYMENT BY ID
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentById(
            Long id,
            CurrentUser actor) {

        requireStaffRole(actor);

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found with ID: " + id));

        return convertToResponse(payment);
    }

    // 3. GET ALL PAYMENTS
    @Transactional(readOnly = true)
    public List<PaymentResponse> getAllPayments(
            CurrentUser actor) {

        requireStaffRole(actor);

        return paymentRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // 4. GET PAYMENT BY APPOINTMENT
    @Transactional(readOnly = true)
    public PaymentResponse getPaymentByAppointment(
            Long appointmentId,
            CurrentUser actor) {

        requireStaffRole(actor);

        if (!appointmentRepository.existsById(appointmentId)) {
            throw new ResourceNotFoundException(
                    "Appointment not found with ID: " + appointmentId);
        }

        Payment payment = paymentRepository
                .findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found for appointment ID: "
                                + appointmentId));

        return convertToResponse(payment);
    }

    // 5. UPDATE PAYMENT STATUS
    @Transactional
    public PaymentResponse updatePaymentStatus(
            Long id,
            PaymentStatus newStatus,
            CurrentUser actor) {

        requireStaffRole(actor);

        if (newStatus == null) {
            throw new IllegalArgumentException(
                    "Payment status is required");
        }

        Payment payment = paymentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment not found with ID: " + id));

        Appointment appointment = appointmentRepository
                .findById(payment.getAppointmentId())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Appointment not found with ID: "
                                + payment.getAppointmentId()));

        if (payment.getPaymentStatus() == PaymentStatus.PAID
                && newStatus == PaymentStatus.PENDING) {

            throw new IllegalStateException(
                    "Paid payments cannot be changed to PENDING. "
                            + "Use a separate refund process.");
        }

        if (newStatus == PaymentStatus.PAID) {

            if (appointment.getAppointmentStatus()
                    == Appointment.AppointmentStatus.CANCELLED
                    || appointment.getAppointmentStatus()
                    == Appointment.AppointmentStatus.NO_SHOW) {

                throw new IllegalStateException(
                        "Cannot mark payment as PAID for cancelled or no-show appointments");
            }

            payment.setPaidAt(Instant.now());

            appointment.setPaymentStatus(
                    Appointment.PaymentStatus.PAID);

            appointment.setPaymentMethod(
                    Appointment.PaymentMethod.valueOf(
                            payment.getPaymentMethod().name()
                    )
            );

        } else {

            payment.setPaidAt(null);

            appointment.setPaymentStatus(
                    Appointment.PaymentStatus.PENDING);

            appointment.setPaymentMethod(null);
        }

        Payment updatedPayment =
                paymentRepository.saveAndFlush(payment);

        appointmentRepository.save(appointment);

        return convertToResponse(updatedPayment);
    }

    // 6. GET PAYMENTS BY STATUS
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentsByStatus(
            PaymentStatus status,
            CurrentUser actor) {

        requireStaffRole(actor);

        if (status == null) {
            throw new IllegalArgumentException(
                    "Payment status is required");
        }

        return paymentRepository
                .findByPaymentStatusOrderByCreatedAtDesc(status)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // 7. CALCULATE TOTAL REVENUE
    @Transactional(readOnly = true)
    public BigDecimal getTotalRevenue(CurrentUser actor) {

        requireStaffRole(actor);

        return paymentRepository.calculateTotalRevenue();
    }

    // 8. REVENUE BETWEEN TWO DATES
    @Transactional(readOnly = true)
    public BigDecimal getRevenueBetween(
            Instant startDate,
            Instant endDate,
            CurrentUser actor) {

        requireStaffRole(actor);

        validateDateRange(startDate, endDate);

        return paymentRepository.calculateRevenueBetween(
                PaymentStatus.PAID,
                startDate,
                endDate);
    }

    // 9. PAYMENT REPORT
    @Transactional(readOnly = true)
    public List<PaymentResponse> getPaymentReport(
            Instant startDate,
            Instant endDate,
            CurrentUser actor) {

        requireStaffRole(actor);

        validateDateRange(startDate, endDate);

        return paymentRepository
                .findByCreatedAtBetweenOrderByCreatedAtDesc(
                        startDate, endDate)
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    // 10. CONVERT ENTITY TO RESPONSE
    private PaymentResponse convertToResponse(Payment payment) {

        return new PaymentResponse(
                payment.getId(),
                payment.getAppointmentId(),
                payment.getAmount(),
                payment.getPaymentMethod(),
                payment.getPaymentStatus(),
                payment.getPaidAt(),
                payment.getRecordedBy(),
                payment.getCreatedAt()
        );
    }

    // 11. VALIDATE DATE RANGE
    private void validateDateRange(
            Instant startDate,
            Instant endDate) {

        if (startDate == null || endDate == null) {
            throw new IllegalArgumentException(
                    "Start date and end date are required");
        }

        if (!startDate.isBefore(endDate)) {
            throw new IllegalArgumentException(
                    "Start date must be before end date");
        }
    }

    // 12. AUTHORIZATION
    private void requireStaffRole(CurrentUser actor) {

        if (actor == null) {
            throw new AccessDeniedException(
                    "Authenticated user is required");
        }

        if (actor.role() != UserRole.MANAGER
                && actor.role() != UserRole.ADMIN) {

            throw new AccessDeniedException(
                    "Only managers and administrators can manage payments");
        }
    }
}
