package lk.medichannel.notification;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByUserId(Long userId, Sort sort);

    @Modifying
    @Query("update Notification n set n.read = true "
            + "where n.notificationType = :notificationType "
            + "and n.referenceType = :referenceType "
            + "and n.referenceId = :referenceId "
            + "and n.read = false")
    int markReferenceRead(@Param("notificationType") String notificationType,
                          @Param("referenceType") String referenceType,
                          @Param("referenceId") Long referenceId);
}
