package lk.medichannel.websocket.dto;

import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;

import java.time.Instant;

/**
 * Queue update delivered privately to the patient who owns the appointment.
 * Does not expose patientId.
 */
public record PatientQueueUpdateMessage(

        String eventType,

        Long appointmentId,

        Long sessionId,

        Integer appointmentNumber,

        AppointmentStatus appointmentStatus,

        Integer nowServingNumber,

        Instant arrivedAt,

        Instant estimatedAt,

        Instant eventTime

) {
}