package lk.medichannel.exception;

public class SpecialisationNotFoundException
        extends ResourceNotFoundException {

    public SpecialisationNotFoundException(Long specialisationId) {
        super("Specialisation not found with ID: " + specialisationId);
    }
}