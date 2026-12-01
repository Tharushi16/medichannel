
package lk.medichannel.notification.service;

import lk.medichannel.notification.dto.NotificationDTO;
import lk.medichannel.notification.entity.Notification;
import lk.medichannel.notification.repository.NotificationRepository;
import lk.medichannel.websocket.service.NotificationWebSocketService;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;

@Service
@Transactional
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationWebSocketService webSocketService;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationWebSocketService webSocketService
    ) {
        this.notificationRepository = notificationRepository;
        this.webSocketService = webSocketService;
    }

    // Convert Entity to DTO
    private NotificationDTO convertToDTO(Notification notification) {

        return new NotificationDTO(
                notification.getId(),
                notification.getUserId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getNotificationType(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }

    // Create Notification and Send Real-Time Update
    public NotificationDTO createNotification(NotificationDTO dto) {

        Notification notification = new Notification();

        notification.setUserId(dto.getUserId());
        notification.setTitle(dto.getTitle());
        notification.setMessage(dto.getMessage());
        notification.setNotificationType(dto.getNotificationType());
        notification.setRead(false);

        Notification savedNotification =
                notificationRepository.save(notification);

        NotificationDTO response = convertToDTO(savedNotification);

        Long userId = savedNotification.getUserId();

        // Send WebSocket notification only after DB commit
        if (TransactionSynchronizationManager.isSynchronizationActive()) {

            TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {

                        @Override
                        public void afterCommit() {
                            webSocketService.sendNotificationToUser(
                                    userId,
                                    response
                            );
                        }
                    }
            );
        }

        return response;
    }

    // Get All Notifications
    @Transactional(readOnly = true)
    public List<NotificationDTO> getAllNotifications() {

        return notificationRepository.findAll()
                .stream()
                .map(this::convertToDTO)
                .toList();
    }

    // Get Notifications By User ID
    @Transactional(readOnly = true)
    public List<NotificationDTO> getNotificationsByUserId(Long userId) {

        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::convertToDTO)
                .toList();
    }

    // Get Unread Notifications
    @Transactional(readOnly = true)
    public List<NotificationDTO> getUnreadNotifications(Long userId) {

        return notificationRepository
                .findByUserIdAndReadFalse(userId)
                .stream()
                .map(this::convertToDTO)
                .toList();
    }

    // Count Unread Notifications
    @Transactional(readOnly = true)
    public long countUnreadNotifications(Long userId) {

        return notificationRepository
                .countByUserIdAndReadFalse(userId);
    }

    // Mark Notification As Read
    public NotificationDTO markAsRead(Long notificationId) {

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Notification not found with ID: "
                                        + notificationId
                        )
                );

        notification.setRead(true);

        Notification updatedNotification =
                notificationRepository.save(notification);

        return convertToDTO(updatedNotification);
    }

    // Delete Notification
    public void deleteNotification(Long notificationId) {

        Notification notification = notificationRepository
                .findById(notificationId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Notification not found with ID: "
                                        + notificationId
                        )
                );

        notificationRepository.delete(notification);
    }
}

