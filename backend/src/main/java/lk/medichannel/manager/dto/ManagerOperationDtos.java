
package lk.medichannel.manager.dto;

import lk.medichannel.payment.entity.Payment;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public final class ManagerOperationDtos {

    private ManagerOperationDtos() {
    }

    public record PaymentRequest(
            Long appointmentId,
            BigDecimal amount,
            Payment.PaymentMethod paymentMethod,
            Payment.PaymentStatus paymentStatus
    ) {
    }

    public record PaymentResponse(
            Long id,
            Long appointmentId,
            BigDecimal amount,
            Payment.PaymentMethod paymentMethod,
            Payment.PaymentStatus paymentStatus,
            Instant paidAt,
            Instant createdAt
    ) {
    }

    public record NoticeRequest(
            String title,
            String content,
            LocalDate publishedDate,
            LocalDate expiresDate,
            boolean active
    ) {
    }

    public record NoticeResponse(
            Long id,
            String title,
            String content,
            Instant publishedAt,
            Instant expiresAt,
            boolean active,
            Instant createdAt
    ) {
    }

    public record FeedbackResponse(
            Long id,
            Long appointmentId,
            Long patientId,
            Integer rating,
            String comment,
            boolean approved,
            boolean hidden,
            Instant createdAt
    ) {
    }

    public record PatientOption(
            Long id,
            String name,
            String phone
    ) {
    }

    public record AppointmentRow(
            Long id,
            Long sessionId,
            Long patientId,
            String patientName,
            Long doctorId,
            Integer appointmentNumber,
            LocalDate sessionDate,
            LocalTime startTime,
            String status
    ) {
    }

    public record ReportSummary(
            long totalAppointments,
            long completedAppointments,
            long cancelledAppointments,
            long noShowAppointments,
            long paidPayments,
            long pendingPayments,
            BigDecimal totalRevenue,
            BigDecimal pendingRevenue,
            long cashPayments,
            long cardPayments,
            BigDecimal cashRevenue,
            BigDecimal cardRevenue,
            long activeNotices,
            BigDecimal averageRating,
            LocalDate fromDate,
            LocalDate toDate,
            Long doctorId,
            String appointmentStatus,
            String paymentMethod,
            String paymentStatus,
            String sessionType,
            BigDecimal currentCashBalance,
            List<DailyReportRow> appointmentsByDay,
            long physicalAppointments,
            long onlineAppointments,
            BigDecimal noShowPercentage,
            List<DoctorReportRow> doctorReports
    ) {
    }

    public record DailyReportRow(
            LocalDate date,
            long appointments
    ) {
    }

    public record DoctorReportRow(
            Long doctorId,
            String doctorName,
            long appointments,
            long completedAppointments,
            long noShowAppointments,
            BigDecimal averageRating
    ) {
    }

    public record CashBalanceResponse(
            BigDecimal currentCashBalance,
            BigDecimal todayCashCollected,
            Instant calculatedAt
    ) {
    }
}
