package lk.medichannel.manager.service;

import lk.medichannel.appointment.repository.AppointmentRepository;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.manager.dto.ManagerDashboardDtos;
import lk.medichannel.patient.PatientRepository;
import lk.medichannel.time.TimeZoneService;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class ManagerDashboardService {

    private final DoctorRepository doctors;
    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final TimeZoneService timeZones;

    public ManagerDashboardService(
            DoctorRepository doctors,
            PatientRepository patients,
            AppointmentRepository appointments,
            TimeZoneService timeZones
    ) {
        this.doctors = doctors;
        this.patients = patients;
        this.appointments = appointments;
        this.timeZones = timeZones;
    }

    /**
     * Builds the operational summary from PostgreSQL for the Manager home
     * screen. The date is evaluated in the application's Colombo timezone so
     * the displayed daily count matches the hospital's local calendar.
     */
    public ManagerDashboardDtos.Overview overview() {
        LocalDate today = LocalDate.now(timeZones.businessZone());

        return new ManagerDashboardDtos.Overview(
                doctors.count(),
                doctors.countByActiveTrue(),
                patients.count(),
                appointments.countForSessionDate(today)
        );
    }
}
