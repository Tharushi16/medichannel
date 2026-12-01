package lk.medichannel.notification;

import java.time.Instant;

public final class NotificationDtos {
    private NotificationDtos() { }

    public record Response(Long id, String notificationType, String title, String message,
                           String referenceType, Long referenceId, boolean read, Instant createdAt) { }
}
