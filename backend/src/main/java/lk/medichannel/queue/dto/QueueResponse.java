
package lk.medichannel.queue.dto;

import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;

import java.time.Instant;

public record QueueResponse(
        Long appointmentId,
        Long sessionId,
        Long patientId,
        Integer appointmentNumber,
        AppointmentStatus appointmentStatus,
        Integer nowServingNumber,
        Instant arrivedAt,
        Instant estimatedAt
) {
}

