
package lk.medichannel.payment.controller;

import jakarta.validation.Valid;

import lk.medichannel.payment.dto.PaymentRequest;
import lk.medichannel.payment.dto.PaymentResponse;
import lk.medichannel.payment.entity.Payment.PaymentStatus;
import lk.medichannel.payment.service.PaymentService;
import lk.medichannel.security.CurrentUser;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@PreAuthorize("hasAnyRole('MANAGER', 'ADMIN')")
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // 1. CREATE PAYMENT
    @PostMapping
    public ResponseEntity<PaymentResponse> createPayment(
            @Valid @RequestBody PaymentRequest request,
            @AuthenticationPrincipal CurrentUser actor) {

        PaymentResponse response =
                paymentService.createPayment(request, actor);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // 2. GET PAYMENT BY ID
    @GetMapping("/{id}")
    public ResponseEntity<PaymentResponse> getPaymentById(
            @PathVariable Long id,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getPaymentById(id, actor)
        );
    }

    // 3. GET ALL PAYMENTS
    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getAllPayments(
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getAllPayments(actor)
        );
    }

    // 4. GET PAYMENT BY APPOINTMENT ID
    @GetMapping("/appointment/{appointmentId}")
    public ResponseEntity<PaymentResponse> getPaymentByAppointment(
            @PathVariable Long appointmentId,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getPaymentByAppointment(
                        appointmentId, actor)
        );
    }

    // 5. UPDATE PAYMENT STATUS
    @PatchMapping("/{id}/status")
    public ResponseEntity<PaymentResponse> updatePaymentStatus(
            @PathVariable Long id,
            @RequestParam PaymentStatus status,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.updatePaymentStatus(
                        id, status, actor)
        );
    }

    // 6. GET PAYMENTS BY STATUS
    @GetMapping("/status/{status}")
    public ResponseEntity<List<PaymentResponse>> getPaymentsByStatus(
            @PathVariable PaymentStatus status,
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getPaymentsByStatus(status, actor)
        );
    }

    // 7. GET TOTAL REVENUE
    @GetMapping("/revenue/total")
    public ResponseEntity<?> getTotalRevenue(
            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getTotalRevenue(actor)
        );
    }

    // 8. GET REVENUE BETWEEN DATES
    @GetMapping("/revenue")
    public ResponseEntity<?> getRevenueBetween(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            Instant startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            Instant endDate,

            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getRevenueBetween(
                        startDate, endDate, actor)
        );
    }

    // 9. GET PAYMENT REPORT
    @GetMapping("/report")
    public ResponseEntity<List<PaymentResponse>> getPaymentReport(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            Instant startDate,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            Instant endDate,

            @AuthenticationPrincipal CurrentUser actor) {

        return ResponseEntity.ok(
                paymentService.getPaymentReport(
                        startDate, endDate, actor)
        );
    }
}
