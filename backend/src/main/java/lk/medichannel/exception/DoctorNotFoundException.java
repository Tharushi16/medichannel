
package lk.medichannel.exception;

public class DoctorNotFoundException extends ResourceNotFoundException {

    public DoctorNotFoundException(Long doctorId) {
        super("Doctor not found with ID: " + doctorId);
    }
}

