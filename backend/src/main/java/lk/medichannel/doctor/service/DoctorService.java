
package lk.medichannel.doctor.service;

import lk.medichannel.doctor.entity.Doctor;
import lk.medichannel.doctor.dto.DoctorPublicResponse;
import lk.medichannel.doctor.dto.DoctorSearchResponse;
import lk.medichannel.doctor.repository.DoctorRepository;

import lk.medichannel.crypto.CryptoService;

import lk.medichannel.specialisation.entity.Specialisation;
import lk.medichannel.specialisation.repository.SpecialisationRepository;

import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import lk.medichannel.user.UserRole;

import lk.medichannel.session.entity.Session;
import lk.medichannel.session.service.SessionService;

import lk.medichannel.exception.DoctorNotFoundException;
import lk.medichannel.exception.ResourceNotFoundException;
import lk.medichannel.exception.DuplicateResourceException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class DoctorService {

    private static final Logger logger =
            LoggerFactory.getLogger(DoctorService.class);

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final SpecialisationRepository specialisationRepository;
    private final CryptoService cryptoService;
    private final SessionService sessionService;

    public DoctorService(
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            SpecialisationRepository specialisationRepository,
            CryptoService cryptoService,
            SessionService sessionService) {

        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.specialisationRepository = specialisationRepository;
        this.cryptoService = cryptoService;
        this.sessionService = sessionService;
    }

    // 1. Retrieve all doctors
    public List<Doctor> getAllDoctors() {
        return doctorRepository.findAll();
    }

    // 2. Retrieve doctor by ID
    public Doctor getDoctorById(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new DoctorNotFoundException(id));
    }

    // 3. Create doctor
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor createDoctor(Doctor doctor) {

        validateDoctorAccount(doctor.getUserId());

        if (doctorRepository.existsByUserId(doctor.getUserId())) {
            throw new DuplicateResourceException(
                    "This user is already registered as a doctor"
            );
        }

        if (doctorRepository.existsBySlmcNumber(doctor.getSlmcNumber())) {
            throw new DuplicateResourceException(
                    "SLMC number already exists"
            );
        }

        validateFee(doctor.getConsultationFee());

        doctor.setActive(true);

        return doctorRepository.save(doctor);
    }

    // 4. Update doctor
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor updateDoctor(Long id, Doctor updatedDoctor) {

        Doctor existingDoctor = getDoctorById(id);

        validateDoctorAccount(updatedDoctor.getUserId());

        if (!Objects.equals(
                existingDoctor.getUserId(),
                updatedDoctor.getUserId())
                && doctorRepository.existsByUserId(updatedDoctor.getUserId())) {

            throw new DuplicateResourceException(
                    "This user is already registered as a doctor"
            );
        }

        if (!Objects.equals(
                existingDoctor.getSlmcNumber(),
                updatedDoctor.getSlmcNumber())
                && doctorRepository.existsBySlmcNumber(
                updatedDoctor.getSlmcNumber())) {

            throw new DuplicateResourceException(
                    "SLMC number already exists"
            );
        }

        validateFee(updatedDoctor.getConsultationFee());

        existingDoctor.setUserId(updatedDoctor.getUserId());
        existingDoctor.setSpecialisationId(
                updatedDoctor.getSpecialisationId()
        );
        existingDoctor.setSlmcNumber(updatedDoctor.getSlmcNumber());
        existingDoctor.setQualifications(
                updatedDoctor.getQualifications()
        );
        existingDoctor.setExperienceYears(
                updatedDoctor.getExperienceYears()
        );
        existingDoctor.setConsultationFee(
                updatedDoctor.getConsultationFee()
        );
        existingDoctor.setBio(updatedDoctor.getBio());

        return doctorRepository.save(existingDoctor);
    }

    // 5. Filter doctors by specialisation
    public List<Doctor> getDoctorsBySpecialisation(Long specialisationId) {
        return doctorRepository.findBySpecialisationId(specialisationId);
    }

    // 6. Retrieve active doctors
    public List<Doctor> getActiveDoctors() {
        return doctorRepository.findByActiveTrue();
    }

    // 7. Retrieve public doctor profiles
    @Transactional(readOnly = true)
    @Cacheable("publicDoctors")
    public List<DoctorPublicResponse> getPublicDoctors() {

        return doctorRepository.findByActiveTrue()
                .stream()
                .filter(doctor -> {

                    User user = userRepository.findById(
                            doctor.getUserId()
                    ).orElse(null);

                    return user != null
                            && user.getRole() == UserRole.DOCTOR
                            && user.isActive();
                })
                .map(this::toPublicResponse)
                .toList();
    }

    // 8. Search public doctors with available sessions
    @Transactional(readOnly = true)
    public List<DoctorSearchResponse> searchPublic(
            String name,
            Long specialisationId,
            LocalDate date,
            Session.SessionType sessionType) {

        var slots = sessionService.getPublicAvailableSessions(
                date,
                sessionType
        );

        return getPublicDoctors()
                .stream()
                .filter(doctor ->
                        specialisationId == null
                                || specialisationId.equals(
                                doctor.specialisationId()
                        )
                )
                .filter(doctor ->
                        name == null
                                || name.isBlank()
                                || doctor.fullName().toLowerCase()
                                .contains(name.trim().toLowerCase())
                                || doctor.specialisationName().toLowerCase()
                                .contains(name.trim().toLowerCase())
                )
                .map(doctor ->
                        new DoctorSearchResponse(
                                doctor,
                                slots.stream()
                                        .filter(slot ->
                                                slot.getDoctorId().equals(
                                                        doctor.id()
                                                )
                                        )
                                        .toList()
                        )
                )
                .filter(result -> !result.sessions().isEmpty())
                .toList();
    }

    // Convert Doctor entity into public response
    private DoctorPublicResponse toPublicResponse(Doctor doctor) {

        String doctorName = decryptPublicName(doctor);

        Specialisation specialisation = specialisationRepository
                .findById(doctor.getSpecialisationId())
                .orElse(null);

        String specialisationName = specialisation != null
                ? specialisation.getName()
                : "General";

        return new DoctorPublicResponse(
                doctor.getId(),
                doctorName,
                doctor.getSpecialisationId(),
                specialisationName,
                doctor.getQualifications(),
                doctor.getExperienceYears(),
                doctor.getConsultationFee(),
                doctor.getBio()
        );
    }

    // Decrypt doctor's public name
    private String decryptPublicName(Doctor doctor) {

        try {

            User user = userRepository.findById(doctor.getUserId())
                    .orElse(null);

            if (user == null) {
                return "Doctor #" + doctor.getId();
            }

            return cryptoService.decrypt(
                    user.getFullNameEncrypted()
            );

        } catch (IllegalArgumentException ex) {

            logger.warn(
                    "Could not decrypt public name for doctor ID {}",
                    doctor.getId()
            );

            return "Doctor #" + doctor.getId();
        }
    }

    // 9. Deactivate doctor
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor deactivateDoctor(Long id) {

        Doctor doctor = getDoctorById(id);
        doctor.setActive(false);

        return doctorRepository.save(doctor);
    }

    // 10. Activate or deactivate doctor
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor setActive(Long id, boolean active) {

        Doctor doctor = getDoctorById(id);
        doctor.setActive(active);

        return doctorRepository.save(doctor);
    }

    // Validate linked doctor account
    private void validateDoctorAccount(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Doctor account not found with ID: " + userId
                ));

        if (user.getRole() != UserRole.DOCTOR || !user.isActive()) {
            throw new IllegalArgumentException(
                    "The linked account must be an active DOCTOR account."
            );
        }
    }

    // 11. Search doctors by SLMC number or qualifications
    public List<Doctor> searchDoctors(String keyword) {

        if (keyword == null || keyword.isBlank()) {
            throw new IllegalArgumentException(
                    "Search keyword cannot be empty"
            );
        }

        String searchKeyword = keyword.trim();

        if (searchKeyword.length() > 100) {
            throw new IllegalArgumentException(
                    "Search keyword cannot exceed 100 characters"
            );
        }

        List<Doctor> slmcResults =
                doctorRepository.findBySlmcNumberContainingIgnoreCase(
                        searchKeyword
                );

        List<Doctor> qualificationResults =
                doctorRepository.findByQualificationsContainingIgnoreCase(
                        searchKeyword
                );

        Map<Long, Doctor> uniqueDoctors = new LinkedHashMap<>();

        for (Doctor doctor : slmcResults) {
            uniqueDoctors.put(doctor.getId(), doctor);
        }

        for (Doctor doctor : qualificationResults) {
            uniqueDoctors.put(doctor.getId(), doctor);
        }

        return new ArrayList<>(uniqueDoctors.values());
    }

    // 12. Retrieve doctor consultation fee
    public BigDecimal getDoctorFee(Long id) {

        Doctor doctor = getDoctorById(id);
        return doctor.getConsultationFee();
    }

    // 13. Update doctor consultation fee
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor updateDoctorFee(Long id, BigDecimal fee) {

        Doctor doctor = getDoctorById(id);

        validateFee(fee);

        doctor.setConsultationFee(fee);

        return doctorRepository.save(doctor);
    }

    // 14. Retrieve doctor qualifications
    public String getDoctorQualifications(Long id) {

        Doctor doctor = getDoctorById(id);
        return doctor.getQualifications();
    }

    // 15. Update doctor qualifications
    @Transactional
    @CacheEvict(value = "publicDoctors", allEntries = true)
    public Doctor updateDoctorQualifications(
            Long id,
            String qualifications) {

        Doctor doctor = getDoctorById(id);

        if (qualifications == null || qualifications.isBlank()) {
            throw new IllegalArgumentException(
                    "Doctor qualifications cannot be empty"
            );
        }

        if (qualifications.length() > 10000) {
            throw new IllegalArgumentException(
                    "Qualifications cannot exceed 10000 characters"
            );
        }

        doctor.setQualifications(qualifications.trim());

        return doctorRepository.save(doctor);
    }

    // Validate consultation fee
    private void validateFee(BigDecimal fee) {

        if (fee == null || fee.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException(
                    "Consultation fee cannot be null or negative"
            );
        }

        if (fee.precision() - fee.scale() > 10
                || fee.scale() > 2) {

            throw new IllegalArgumentException(
                    "Consultation fee must have maximum 10 integer digits and 2 decimal places"
            );
        }
    }
}
