package lk.medichannel.notification;

import lk.medichannel.security.CurrentUser;
import lk.medichannel.user.UserRole;
import lk.medichannel.user.UserRepository;
import lk.medichannel.websocket.service.NotificationWebSocketService;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;

/** Stores and retrieves private operational notifications for staff accounts. */
@Service
public class NotificationService {
    private final NotificationRepository notifications;
    private final UserRepository users;
    private final NotificationWebSocketService webSocket;

    public NotificationService(NotificationRepository notifications, UserRepository users,
                               NotificationWebSocketService webSocket) {
        this.notifications = notifications;
        this.users = users;
        this.webSocket = webSocket;
    }

    public void notifyRole(UserRole role, String type, String title, String message) {
        notifyRole(role, type, title, message, null, null);
    }

    /** Creates an actionable notification linked to the record needing work. */
    public void notifyRole(UserRole role, String type, String title, String message,
                           String referenceType, Long referenceId) {
        users.findAllByRoleAndActiveTrue(role).forEach(user -> {
            notifyUser(user.getId(), type, title, message, referenceType, referenceId);
        });
    }

    /** Persists a user notification and publishes the same record over WebSocket. */
    @Transactional
    public NotificationDtos.Response notifyUser(Long userId, String type, String title, String message,
                                                String referenceType, Long referenceId) {
        Notification notification = new Notification();
        notification.setUserId(userId);
        notification.setNotificationType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setReferenceType(referenceType);
        notification.setReferenceId(referenceId);

        Notification saved = notifications.saveAndFlush(notification);
        NotificationDtos.Response response = response(saved);
        // Do not publish an event for a transaction that later rolls back.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    webSocket.sendNotificationToUser(userId, response);
                }
            });
        } else {
            webSocket.sendNotificationToUser(userId, response);
        }
        return response;
    }

    @Transactional(readOnly = true)
    public List<NotificationDtos.Response> mine(CurrentUser actor) {
        if (actor == null) throw new AccessDeniedException("Authenticated user is required.");
        return notifications.findByUserId(actor.id(), Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream().map(this::response).toList();
    }

    @Transactional
    public NotificationDtos.Response markRead(Long id, CurrentUser actor) {
        if (actor == null) throw new AccessDeniedException("Authenticated user is required.");
        Notification notification = notifications.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found."));
        if (!actor.id().equals(notification.getUserId())) {
            throw new AccessDeniedException("You may only update your own notifications.");
        }
        notification.setRead(true);
        return response(notifications.save(notification));
    }

    /** Clears all role recipients for the exact completed business record. */
    @Transactional
    public void clearForReference(String notificationType, String referenceType, Long referenceId) {
        if (referenceId != null) {
            notifications.markReferenceRead(notificationType, referenceType, referenceId);
        }
    }

    private NotificationDtos.Response response(Notification item) {
        return new NotificationDtos.Response(item.getId(), item.getNotificationType(), item.getTitle(),
                item.getMessage(), item.getReferenceType(), item.getReferenceId(), item.isRead(), item.getCreatedAt());
    }
}
