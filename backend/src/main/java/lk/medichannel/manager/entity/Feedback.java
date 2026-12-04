package lk.medichannel.manager.entity;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "feedback")
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_id", nullable = false, unique = true)
    private Long appointmentId;

    @Column(name = "patient_id", nullable = false)
    private Long patientId;

    @Column(nullable = false)
    private Integer rating;

    @Column(columnDefinition = "TEXT")
    private String comment;

    @Column(name = "is_approved", nullable = false)
    private boolean approved;

    @Column(name = "is_hidden", nullable = false)
    private boolean hidden;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    public Long getId() { return id; }
    public Long getAppointmentId() { return appointmentId; }
    public Long getPatientId() { return patientId; }
    public Integer getRating() { return rating; }
    public String getComment() { return comment; }
    public void setAppointmentId(Long value) { appointmentId = value; }
    public void setPatientId(Long value) { patientId = value; }
    public void setRating(Integer value) { rating = value; }
    public void setComment(String value) { comment = value; }
    public boolean isApproved() { return approved; }
    public void setApproved(boolean value) { approved = value; }
    public boolean isHidden() { return hidden; }
    public void setHidden(boolean value) { hidden = value; }
    public Instant getCreatedAt() { return createdAt; }
}
