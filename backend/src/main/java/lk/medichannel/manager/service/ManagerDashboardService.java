package lk.medichannel.manager.service;

import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.manager.dto.ManagerDashboardDtos;
import lk.medichannel.patient.PatientRepository;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.ZoneId;

@Service
public class ManagerDashboardService {

    private static final ZoneId SRI_LANKA_ZONE = ZoneId.of("Asia/Colombo");

    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;

    public ManagerDashboardService(
            DoctorRepository doctors,
            PatientRepository patients,
            AppointmentRepository appointments
    ) {
        this.doctors = doctors;
        this.patients = patients;
        this.appointments = appointments;
    }

    /**
     * Builds the operational summary from PostgreSQL for the Manager home
     * screen. The date is evaluated in the application's Colombo timezone so
     * the displayed daily count matches the hospital's local calendar.
     */
    public ManagerDashboardDtos.Overview overview() {
        LocalDate today = LocalDate.now(SRI_LANKA_ZONE);

        return new ManagerDashboardDtos.Overview(
                doctors.count(),
                doctors.countByActiveTrue(),
                patients.count(),
                appointments.countForSessionDate(today)
        );
    }
}
