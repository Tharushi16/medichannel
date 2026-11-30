package lk.medichannel.notice;

import java.time.Instant;

/** Public notice representation without internal author information. */
public record NoticeDtos(
        Long id,
        String title,
        String content,
        Instant publishedAt,
        Instant expiresAt
) {
}
