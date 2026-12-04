package lk.medichannel.manager.repository;

import lk.medichannel.manager.entity.Notice;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NoticeRepository extends JpaRepository<Notice, Long> {
}
