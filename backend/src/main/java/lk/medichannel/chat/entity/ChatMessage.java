package lk.medichannel.chat.entity;

import jakarta.persistence.*;

import java.time.Instant;

/** Stores only encrypted chat content; sender and timestamps remain queryable. */
@Entity
@Table(name = "chat_messages")
public class ChatMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "consultation_id", nullable = false)
    private Long consultationId;

    @Column(name = "sender_user_id", nullable = false)
    private Long senderUserId;

    @Column(name = "message_encrypted", nullable = false, columnDefinition = "TEXT")
    private String messageEncrypted;

    @Column(name = "message_length", nullable = false)
    private Short messageLength;

    @Column(name = "sent_at", nullable = false, insertable = false, updatable = false)
    private Instant sentAt;

    @PrePersist
    void onCreate() {
        if (sentAt == null) sentAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getConsultationId() { return consultationId; }
    public void setConsultationId(Long value) { this.consultationId = value; }
    public Long getSenderUserId() { return senderUserId; }
    public void setSenderUserId(Long value) { this.senderUserId = value; }
    public String getMessageEncrypted() { return messageEncrypted; }
    public void setMessageEncrypted(String value) { this.messageEncrypted = value; }
    public Short getMessageLength() { return messageLength; }
    public void setMessageLength(Short value) { this.messageLength = value; }
    public Instant getSentAt() { return sentAt; }
}
