
package lk.medichannel.doctor.service;

import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import lk.medichannel.user.UserRole;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;

    public DoctorService(
            DoctorRepository doctorRepository,
            UserRepository userRepository) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
    }

    // Get all doctors
    public List<Doctor> getAllDoctors() {
        return doctorRepository.findAll();
    }

    // Get doctor by ID
    public Doctor getDoctorById(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() ->
                        new EntityNotFoundException(
                                "Doctor not found with ID: " + id));
    }

    // Create doctor
    public Doctor createDoctor(Doctor doctor) {

        validateDoctorAccount(doctor.getUserId());

        if (doctorRepository.existsByUserId(doctor.getUserId())) {
            throw new IllegalArgumentException(
                    "This user is already registered as a doctor");
        }

        if (doctorRepository.existsBySlmcNumber(doctor.getSlmcNumber())) {
            throw new IllegalArgumentException(
                    "SLMC number already exists");
        }

        doctor.setActive(true);

        return doctorRepository.save(doctor);
    }

    // Update doctor
    @Transactional
    public Doctor updateDoctor(Long id, Doctor updatedDoctor) {

        Doctor existingDoctor = getDoctorById(id);

        validateDoctorAccount(updatedDoctor.getUserId());

        if (!Objects.equals(existingDoctor.getUserId(),
                updatedDoctor.getUserId())
                && doctorRepository.existsByUserId(updatedDoctor.getUserId())) {
            throw new IllegalArgumentException(
                    "This user is already registered as a doctor");
        }

        if (!Objects.equals(existingDoctor.getSlmcNumber(),
                updatedDoctor.getSlmcNumber())
                && doctorRepository.existsBySlmcNumber(
                updatedDoctor.getSlmcNumber())) {
            throw new IllegalArgumentException(
                    "SLMC number already exists");
        }

        existingDoctor.setUserId(updatedDoctor.getUserId());
        existingDoctor.setSpecialisationId(
                updatedDoctor.getSpecialisationId());
        existingDoctor.setSlmcNumber(updatedDoctor.getSlmcNumber());
        existingDoctor.setQualifications(
                updatedDoctor.getQualifications());
        existingDoctor.setExperienceYears(
                updatedDoctor.getExperienceYears());
        existingDoctor.setConsultationFee(
                updatedDoctor.getConsultationFee());
        existingDoctor.setBio(updatedDoctor.getBio());

        return doctorRepository.save(existingDoctor);
    }

    // Get doctors by specialisation
    public List<Doctor> getDoctorsBySpecialisation(Long specialisationId) {
        return doctorRepository.findBySpecialisationId(specialisationId);
    }

    // Get active doctors
    public List<Doctor> getActiveDoctors() {
        return doctorRepository.findByActiveTrue();
    }

    // Deactivate doctor
    @Transactional
    public Doctor deactivateDoctor(Long id) {

        Doctor doctor = getDoctorById(id);
        doctor.setActive(false);

        return doctorRepository.save(doctor);
    }

    @Transactional
    public Doctor setActive(Long id, boolean active) {
        Doctor doctor = getDoctorById(id);
        doctor.setActive(active);
        return doctorRepository.save(doctor);
    }

    private void validateDoctorAccount(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Doctor account not found with ID: " + userId));

        if (user.getRole() != UserRole.DOCTOR || !user.isActive()) {
            throw new IllegalArgumentException(
                    "The linked account must be an active DOCTOR account.");
        }
    }

    // Search doctors by SLMC number or qualifications
    public List<Doctor> searchDoctors(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            throw new IllegalArgumentException(
                    "Search keyword cannot be empty");
        }

        String searchKeyword = keyword.trim();

        if (searchKeyword.length() > 100) {
            throw new IllegalArgumentException(
                    "Search keyword cannot exceed 100 characters");
        }

        List<Doctor> doctors =
                doctorRepository.findBySlmcNumberContainingIgnoreCase(
                        searchKeyword);

        doctors.addAll(
                doctorRepository.findByQualificationsContainingIgnoreCase(
                        searchKeyword));

        return doctors.stream().distinct().toList();
    }

    // Get consultation fee
    public BigDecimal getDoctorFee(Long id) {
        return getDoctorById(id).getConsultationFee();
    }

    // Update consultation fee
    @Transactional
    public Doctor updateDoctorFee(Long id, BigDecimal fee) {

        validateFee(fee);

        Doctor doctor = getDoctorById(id);
        doctor.setConsultationFee(fee);

        return doctorRepository.save(doctor);
    }

    // Get qualifications
    public String getDoctorQualifications(Long id) {
        return getDoctorById(id).getQualifications();
    }

    // Update qualifications
    @Transactional
    public Doctor updateDoctorQualifications(
            Long id, String qualifications) {

        if (qualifications == null || qualifications.isBlank()) {
            throw new IllegalArgumentException(
                    "Qualifications cannot be empty");
        }

        if (qualifications.length() > 10000) {
            throw new IllegalArgumentException(
                    "Qualifications cannot exceed 10000 characters");
        }

        Doctor doctor = getDoctorById(id);
        doctor.setQualifications(qualifications.trim());

        return doctorRepository.save(doctor);
    }

    private void validateFee(BigDecimal fee) {
        if (fee == null || fee.signum() < 0) {
            throw new IllegalArgumentException(
                    "Consultation fee cannot be negative or empty");
        }

        BigDecimal normalized = fee.stripTrailingZeros();
        int fractionDigits = Math.max(0, normalized.scale());
        int integerDigits = Math.max(
                0,
                normalized.precision() - normalized.scale());

        // Keep service calls consistent with the database NUMERIC(12,2) rule.
        if (fractionDigits > 2 || integerDigits > 10) {
            throw new IllegalArgumentException(
                    "Consultation fee must contain at most 10 integer digits and 2 decimals");
        }
    }

}
