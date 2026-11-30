package lk.medichannel.manager.dto;

public final class ManagerDashboardDtos {

    private ManagerDashboardDtos() {
    }

    public record Overview(
            long totalDoctors,
            long activeDoctors,
            long totalPatients,
            long todaysAppointments
    ) {
    }
}
