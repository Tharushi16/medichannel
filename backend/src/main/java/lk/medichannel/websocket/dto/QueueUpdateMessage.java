
package lk.medichannel.websocket.dto;

import lk.medichannel.appointment.entity.Appointment.AppointmentStatus;

import java.time.Instant;

public record QueueUpdateMessage(

        String eventType,

        Long appointmentId,

        Long sessionId,

        Long patientId,

        Integer appointmentNumber,

        AppointmentStatus appointmentStatus,

        Integer nowServingNumber,

        Instant arrivedAt,

        Instant estimatedAt,

        Instant eventTime

) {
}
