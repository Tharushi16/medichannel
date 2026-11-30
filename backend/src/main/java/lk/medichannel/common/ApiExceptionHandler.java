package lk.medichannel.common;

import jakarta.persistence.EntityNotFoundException;
import lk.medichannel.auth.AuthenticationFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(AuthenticationFailureException.class)
    public ResponseEntity<Map<String, String>> unauthorized() {
        return response(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> forbidden() {
        return response(HttpStatus.FORBIDDEN, "Access denied.");
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(
            EntityNotFoundException exception) {
        return response(HttpStatus.NOT_FOUND, safeMessage(exception));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(
            IllegalArgumentException exception) {
        return response(HttpStatus.BAD_REQUEST, safeMessage(exception));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflict(
            IllegalStateException exception) {
        // State-transition, booking-cutoff, and capacity failures are client
        // conflicts, not server errors. Returning 409 lets the UI refresh the
        // current session state instead of showing a generic 500 failure.
        return response(HttpStatus.CONFLICT, safeMessage(exception));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validation(
            MethodArgumentNotValidException exception) {

        String message = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .orElse("Validation failed.");

        return response(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> dataConflict() {
        return response(
                HttpStatus.CONFLICT,
                "The requested change conflicts with existing data.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> unexpected() {
        // Do not expose SQL, stack traces, ciphertext, tokens, or configuration
        // values to clients. Detailed diagnostics belong in protected server logs.
        return response(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "An unexpected server error occurred.");
    }

    private String safeMessage(Exception exception) {
        return exception.getMessage() == null
                ? "The request could not be completed."
                : exception.getMessage();
    }

    private ResponseEntity<Map<String, String>> response(
            HttpStatus status,
            String message) {
        return ResponseEntity.status(status).body(Map.of("message", message));
    }
}
