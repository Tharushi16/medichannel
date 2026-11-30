package lk.medichannel.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class ChatDtos {
    private ChatDtos() { }

    public record SendRequest(@NotBlank @Size(max = 1000) String message) { }

    public record Response(
            Long id,
            Long consultationId,
            Long senderUserId,
            String message,
            Instant sentAt
    ) { }
}
