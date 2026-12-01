package lk.medichannel.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository
        extends JpaRepository<User, Long> {

    Optional<User> findByEmailLookupHash(String emailLookupHash);

    Page<User> findAllByRole(UserRole role, Pageable pageable);

    List<User> findAllByRoleAndActiveTrue(UserRole role);
}
