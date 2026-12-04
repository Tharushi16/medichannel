package lk.medichannel.cashier;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lk.medichannel.manager.dto.ManagerOperationDtos;
import lk.medichannel.manager.service.ManagerOperationsService;
import lk.medichannel.notification.NotificationService;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Cashier-only payment operations; managers retain their separate operations API. */
@RestController
@RequestMapping("/api/cashier")
@PreAuthorize("hasRole('CASHIER')")
public class CashierController {
    private final ManagerOperationsService operations;
    private final NotificationService notifications;

    public CashierController(ManagerOperationsService operations, NotificationService notifications) {
        this.operations = operations;
        this.notifications = notifications;
    }

    @GetMapping("/payments")
    public List<ManagerOperationDtos.PaymentResponse> payments() { return operations.listPayments(); }

    @PostMapping("/payments")
    public ManagerOperationDtos.PaymentResponse create(@Valid @RequestBody ManagerOperationDtos.PaymentRequest request,
                                                       @AuthenticationPrincipal CurrentUser actor) {
        ManagerOperationDtos.PaymentResponse created = operations.createPayment(request, actor.id());
        clearPaymentNotification(created);
        return created;
    }

    @PutMapping("/payments/{id}")
    public ManagerOperationDtos.PaymentResponse update(@Positive @PathVariable Long id,
                                                       @Valid @RequestBody ManagerOperationDtos.PaymentRequest request,
                                                       @AuthenticationPrincipal CurrentUser actor) {
        ManagerOperationDtos.PaymentResponse updated = operations.updatePayment(id, request, actor.id());
        clearPaymentNotification(updated);
        return updated;
    }

    /** Clears the matching review alert only after the payment is persisted as paid. */
    private void clearPaymentNotification(ManagerOperationDtos.PaymentResponse payment) {
        if (payment.paymentStatus() == lk.medichannel.payment.entity.Payment.PaymentStatus.PAID) {
            notifications.clearForReference(
                    "PAYMENT_REVIEW",
                    "APPOINTMENT",
                    payment.appointmentId()
            );
        }
    }

    @GetMapping("/balance")
    public ManagerOperationDtos.CashBalanceResponse balance() { return operations.cashBalance(); }
}
