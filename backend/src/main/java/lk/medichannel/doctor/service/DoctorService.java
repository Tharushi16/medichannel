
package lk.medichannel.doctor.service;

import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.dto.DoctorPublicResponse;
import lk.medichannel.doctor.dto.DoctorSearchResponse;
import lk.medichannel.crypto.CryptoService;
import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.repository.SpecialisationRepository;
import lk.medichannel.doctor.repository.DoctorRepository;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import lk.medichannel.user.UserRole;
import lk.medichannel.session.entity.Session;
import lk.medichannel.session.service.SessionService;

import jakarta.persistence.EntityNotFoundException;

import org.springframework.stereotype.Service;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

@Service
public class DoctorService {

    private static final Logger log = LoggerFactory.getLogger(DoctorService.class);

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final SpecialisationRepository specialisations;
    private final CryptoService crypto;
    private final SessionService sessionService;

    public DoctorService(
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            SpecialisationRepository specialisations,
            CryptoService crypto,
            SessionService sessionService) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.specialisations = specialisations;
        this.crypto = crypto;
        this.sessionService = sessionService;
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
    @CacheEvict(value = "publicDoctors", allEntries = true)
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
    @CacheEvict(value = "publicDoctors", allEntries = true)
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

    /** Returns only public doctor fields and resolves the encrypted display name server-side. */
    @Transactional(readOnly = true)
    @Cacheable("publicDoctors")
    public List<DoctorPublicResponse> getPublicDoctors() {
        return doctorRepository.findByActiveTrue().stream()
                .filter(doctor -> userRepository.findById(doctor.getUserId())
                        .map(user -> user.isActive() && user.getRole() == UserRole.DOCTOR)
                        .orElse(false))
                .map(this::toPublicResponse)
                .toList();
    }

    /** Searches doctor identity, specialisation, date, type and remaining capacity together. */
    @Transactional(readOnly = true)
    public List<DoctorSearchResponse> searchPublic(String name, Long specialisationId,
                                                    java.time.LocalDate date,
                                                    Session.SessionType sessionType) {
        var slots = sessionService.getPublicAvailableSessions(date, sessionType);
        return getPublicDoctors().stream()
                .filter(doctor -> specialisationId == null || specialisationId.equals(doctor.specialisationId()))
                .filter(doctor -> name == null || name.isBlank()
                        || doctor.fullName().toLowerCase().contains(name.trim().toLowerCase())
                        || doctor.specialisationName().toLowerCase().contains(name.trim().toLowerCase()))
                .map(doctor -> new DoctorSearchResponse(doctor, slots.stream()
                        .filter(slot -> slot.getDoctorId().equals(doctor.id())).toList()))
                .filter(result -> !result.sessions().isEmpty())
                .toList();
    }

    /** Joins the encrypted user name and specialisation into a safe public doctor DTO. */
    private DoctorPublicResponse toPublicResponse(Doctor doctor) {
        String name = userRepository.findById(doctor.getUserId())
                .map(user -> decryptPublicName(user, doctor.getId()))
                .orElse("Doctor #" + doctor.getId());
        String specialisationName = specialisations.findById(doctor.getSpecialisationId())
                .map(Specialisation::getName)
                .orElse("General practice");
        return new DoctorPublicResponse(
                doctor.getId(),
                name,
                doctor.getSpecialisationId(),
                specialisationName,
                doctor.getQualifications(),
                doctor.getExperienceYears(),
                doctor.getConsultationFee(),
                doctor.getBio()
        );
    }

    /**
     * Public doctor browsing must remain available when an old local fixture
     * contains placeholder ciphertext. The invalid value is never exposed;
     * the record gets a safe identifier and the protected server log records
     * the data-quality problem for a later seed repair.
     */
    private String decryptPublicName(User user, Long doctorId) {
        try {
            return crypto.decrypt(user.getFullNameEncrypted());
        } catch (IllegalArgumentException exception) {
            log.warn("Doctor {} has an unreadable encrypted display name for user {}; using a safe fallback",
                    doctorId, user.getId());
            return "Doctor #" + doctorId;
        }
    }

    // Deactivate doctor
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor deactivateDoctor(Long id) {

        Doctor doctor = getDoctorById(id);
        doctor.setActive(false);

        return doctorRepository.save(doctor);
    }

    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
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
    @CacheEvict(value = "publicDoctors", allEntries = true)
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
    @CacheEvict(value = "publicDoctors", allEntries = true)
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
