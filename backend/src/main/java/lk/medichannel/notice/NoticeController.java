package lk.medichannel.notice;

import lk.medichannel.manager.entity.Notice;
import lk.medichannel.manager.repository.NoticeRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;

/** Public endpoint for currently active hospital notices. */
@RestController
@RequestMapping("/api/notices")
public class NoticeController {

    private final NoticeRepository notices;

    public NoticeController(NoticeRepository notices) {
        this.notices = notices;
    }

    /** Returns only published, non-expired active notices and hides internal author IDs. */
    @GetMapping
    public List<NoticeDtos> active() {
        Instant now = Instant.now();
        return notices.findAll().stream()
                .filter(Notice::isActive)
                .filter(notice -> notice.getPublishedAt() == null || !notice.getPublishedAt().isAfter(now))
                .filter(notice -> notice.getExpiresAt() == null || notice.getExpiresAt().isAfter(now))
                .sorted(Comparator.comparing(Notice::getPublishedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(notice -> new NoticeDtos(notice.getId(), notice.getTitle(), notice.getContent(),
                        notice.getPublishedAt(), notice.getExpiresAt()))
                .toList();
    }
}
