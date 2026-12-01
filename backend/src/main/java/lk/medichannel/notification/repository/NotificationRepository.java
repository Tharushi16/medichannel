
package lk.medichannel.notification.repository;

import lk.medichannel.notification.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository
        extends JpaRepository<Notification, Long> {

    // Get all notifications of a specific user
    List<Notification> findByUserId(Long userId);

    // Get unread notifications of a user
    List<Notification> findByUserIdAndReadFalse(Long userId);

    // Get notifications ordered by newest first
    List<Notification> findByUserIdOrderByCreatedAtDesc(Long userId);

    // Count unread notifications
    long countByUserIdAndReadFalse(Long userId);
}
