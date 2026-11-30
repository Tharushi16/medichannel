package lk.medichannel.consultation.entity;

import jakarta.persistence.*;

import java.time.Instant;

/**
 * The persisted medical record for one appointment.
 *
 * Plain medical text is never stored in this entity. The service encrypts
 * every populated field before it reaches PostgreSQL and decrypts it only for
 * an authorised patient or the assigned doctor.
 */
@Entity
@Table(name = "consultations")
public class Consultation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "appointment_id", nullable = false, unique = true)
    private Long appointmentId;

    @Column(name = "diagnosis_summary_encrypted", columnDefinition = "TEXT")
    private String diagnosisSummaryEncrypted;

    @Column(name = "advice_encrypted", columnDefinition = "TEXT")
    private String adviceEncrypted;

    @Column(name = "prescription_encrypted", columnDefinition = "TEXT")
    private String prescriptionEncrypted;

    @Column(name = "consultation_notes_encrypted", columnDefinition = "TEXT")
    private String consultationNotesEncrypted;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    public Long getId() { return id; }
    public Long getAppointmentId() { return appointmentId; }
    public void setAppointmentId(Long appointmentId) { this.appointmentId = appointmentId; }
    public String getDiagnosisSummaryEncrypted() { return diagnosisSummaryEncrypted; }
    public void setDiagnosisSummaryEncrypted(String value) { this.diagnosisSummaryEncrypted = value; }
    public String getAdviceEncrypted() { return adviceEncrypted; }
    public void setAdviceEncrypted(String value) { this.adviceEncrypted = value; }
    public String getPrescriptionEncrypted() { return prescriptionEncrypted; }
    public void setPrescriptionEncrypted(String value) { this.prescriptionEncrypted = value; }
    public String getConsultationNotesEncrypted() { return consultationNotesEncrypted; }
    public void setConsultationNotesEncrypted(String value) { this.consultationNotesEncrypted = value; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
}
