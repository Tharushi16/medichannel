package lk.medichannel.notification;

import jakarta.validation.constraints.Positive;
import lk.medichannel.security.CurrentUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping("/mine")
    public List<NotificationDtos.Response> mine(@AuthenticationPrincipal CurrentUser actor) {
        return notifications.mine(actor);
    }

    @PatchMapping("/{id}/read")
    public NotificationDtos.Response markRead(@Positive @PathVariable Long id,
                                              @AuthenticationPrincipal CurrentUser actor) {
        return notifications.markRead(id, actor);
    }
}
