package lk.medichannel.audit;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("""
            SELECT log FROM AuditLog log
            WHERE LOWER(log.action) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(log.entityType, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(log.entityId, '')) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(log.ipAddress, '')) LIKE LOWER(CONCAT('%', :search, '%'))
            """)
    Page<AuditLog> search(@Param("search") String search, Pageable pageable);
}
