package lk.medichannel.patient;

import lk.medichannel.crypto.CryptoService;
import lk.medichannel.patient.dto.PatientDtos;
import lk.medichannel.security.CurrentUser;
import lk.medichannel.time.TimeZoneService;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Locale;

/** Loads and updates only the profile belonging to the authenticated patient. */
@Service
@Transactional
public class PatientService {

    private final PatientRepository patients;
    private final UserRepository users;
    private final CryptoService crypto;
    private final TimeZoneService timeZones;

    public PatientService(PatientRepository patients, UserRepository users, CryptoService crypto, TimeZoneService timeZones) {
        this.patients = patients;
        this.users = users;
        this.crypto = crypto;
        this.timeZones = timeZones;
    }

    /** Returns decrypted profile values only after resolving the current user's patient record. */
    @Transactional(readOnly = true)
    public PatientDtos.ProfileResponse getProfile(CurrentUser actor) {
        Patient patient = ownPatient(actor);
        User user = users.findById(actor.id())
                .orElseThrow(() -> new AccessDeniedException("User profile not found."));

        return toResponse(patient, user);
    }

    /** Updates editable contact fields while keeping identity fields immutable. */
    public PatientDtos.ProfileResponse updateProfile(
            PatientDtos.ProfileUpdateRequest request,
            CurrentUser actor
    ) {
        Patient patient = ownPatient(actor);
        User user = users.findById(actor.id())
                .orElseThrow(() -> new AccessDeniedException("User profile not found."));

        String phone = request.phone().trim();
        if (!phone.matches("07[0-9]{8}")) {
            throw new IllegalArgumentException("Phone number must use the 07XXXXXXXX format.");
        }

        String address = request.address() == null ? "" : request.address().trim();
        if (address.length() < 5) {
            throw new IllegalArgumentException("Address must contain at least 5 characters.");
        }

        String gender = request.gender() == null ? "" : request.gender().trim().toUpperCase(Locale.ROOT);
        if (!gender.isBlank() && !java.util.Set.of("MALE", "FEMALE", "OTHER", "PREFER_NOT_TO_SAY").contains(gender)) {
            throw new IllegalArgumentException("Gender is not valid.");
        }

        String timeZone = timeZones.validateUserZone(request.timeZone());

        patient.setPhoneEncrypted(crypto.encrypt(phone));
        patient.setAddressEncrypted(crypto.encrypt(address));
        patient.setGender(gender.isBlank() ? null : gender);
        patients.save(patient);
        user.setTimeZone(timeZone);
        users.save(user);

        return toResponse(patient, user);
    }

    /** Resolves the current user's only patient profile for ownership enforcement. */
    private Patient ownPatient(CurrentUser actor) {
        if (actor == null) {
            throw new AccessDeniedException("Authenticated user is required.");
        }
        return patients.findByUserId(actor.id())
                .orElseThrow(() -> new AccessDeniedException("The authenticated account has no patient profile."));
    }

    /** Decrypts profile fields only after the caller has passed the ownership check. */
    private PatientDtos.ProfileResponse toResponse(Patient patient, User user) {
        return new PatientDtos.ProfileResponse(
                patient.getId(),
                decrypt(user.getFullNameEncrypted()),
                decrypt(user.getEmailCiphertext()),
                decrypt(patient.getNicEncrypted()),
                LocalDate.parse(decrypt(patient.getDateOfBirthEncrypted())),
                patient.getGender(),
                decrypt(patient.getPhoneEncrypted()),
                decrypt(patient.getAddressEncrypted()),
                user.getTimeZone()
        );
    }

    /** Keeps decryption in one place so profile responses never expose ciphertext. */
    private String decrypt(String value) {
        return crypto.decrypt(value);
    }
}
