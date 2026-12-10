package lk.medichannel.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailLookupHash(String emailLookupHash);

    Page<User> findAllByRole(UserRole role, Pageable pageable);

    List<User> findAllByRoleAndActiveTrue(UserRole role);

    @Query("""
            SELECT u FROM User u
            WHERE (:role IS NULL OR u.role = :role)
              AND (:active IS NULL OR u.active = :active)
              AND (:idSearch IS NULL OR u.id = :idSearch)
              AND (:emailHash IS NULL OR u.emailLookupHash = :emailHash)
            """)
    Page<User> searchForAdmin(
            @Param("role") UserRole role,
            @Param("active") Boolean active,
            @Param("idSearch") Long idSearch,
            @Param("emailHash") String emailHash,
            Pageable pageable
    );
}
