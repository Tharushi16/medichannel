package lk.medichannel.common;

import jakarta.validation.ConstraintViolationException;
import jakarta.persistence.EntityNotFoundException;
import lk.medichannel.auth.AuthenticationFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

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

    @ExceptionHandler({
            ConstraintViolationException.class,
            HandlerMethodValidationException.class
    })
    public ResponseEntity<Map<String, String>> constraintViolation() {
        // Covers @Positive/@Size validation on path variables and query params,
        // including Spring MVC's method-validation exception type.
        return response(HttpStatus.BAD_REQUEST, "One or more request parameters are invalid.");
    }

    @ExceptionHandler({
            MethodArgumentTypeMismatchException.class,
            HttpMessageNotReadableException.class,
            MissingServletRequestParameterException.class
    })
    public ResponseEntity<Map<String, String>> malformedRequest() {
        // Keep parser details out of the API response; they may contain internal
        // type names or raw request values.
        return response(HttpStatus.BAD_REQUEST, "The request format or parameter value is invalid.");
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
