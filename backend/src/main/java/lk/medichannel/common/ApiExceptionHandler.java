package lk.medichannel.common;

import jakarta.validation.ConstraintViolationException;
import jakarta.persistence.EntityNotFoundException;
import jakarta.servlet.http.HttpServletRequest;
import lk.medichannel.auth.AuthenticationFailureException;
import lk.medichannel.exception.DuplicateResourceException;
import lk.medichannel.exception.ResourceNotFoundException;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(AuthenticationFailureException.class)
    public ResponseEntity<Map<String, String>> unauthorized(HttpServletRequest request) {
        log.warn("{} {} rejected: invalid credentials", request.getMethod(), request.getRequestURI());
        return response(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, String>> forbidden(HttpServletRequest request) {
        log.warn("{} {} rejected: access denied", request.getMethod(), request.getRequestURI());
        return response(HttpStatus.FORBIDDEN, "Access denied.");
    }

    @ExceptionHandler(DuplicateResourceException.class)
    public ResponseEntity<Map<String, String>> duplicateResource(
            DuplicateResourceException exception,
            HttpServletRequest request) {
        log.warn("{} {} returned 409: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        return response(HttpStatus.CONFLICT, safeMessage(exception));
    }

    @ExceptionHandler(EntityNotFoundException.class)
    public ResponseEntity<Map<String, String>> notFound(
            EntityNotFoundException exception,
            HttpServletRequest request) {
        log.warn("{} {} returned 404: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        return response(HttpStatus.NOT_FOUND, safeMessage(exception));
    }

    // Without this, the catch-all Exception handler below turns "not found"
    // into a 500 whenever this advice is consulted first.
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<Map<String, String>> resourceNotFound(
            ResourceNotFoundException exception,
            HttpServletRequest request) {
        log.warn("{} {} returned 404: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        return response(HttpStatus.NOT_FOUND, safeMessage(exception));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> badRequest(
            IllegalArgumentException exception,
            HttpServletRequest request) {
        log.warn("{} {} returned 400: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        return response(HttpStatus.BAD_REQUEST, safeMessage(exception));
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, String>> conflict(
            IllegalStateException exception,
            HttpServletRequest request) {
        log.warn("{} {} returned 409: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        // State-transition, booking-cutoff, and capacity failures are client
        // conflicts, not server errors. Returning 409 lets the UI refresh the
        // current session state instead of showing a generic 500 failure.
        return response(HttpStatus.CONFLICT, safeMessage(exception));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> validation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request) {

        String message = exception.getBindingResult()
                .getFieldErrors()
                .stream()
                .findFirst()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .orElse("Validation failed.");

        log.warn("{} {} returned 400 validation error: {}", request.getMethod(), request.getRequestURI(), message);
        return response(HttpStatus.BAD_REQUEST, message);
    }

    @ExceptionHandler({
            ConstraintViolationException.class,
            HandlerMethodValidationException.class
    })
    public ResponseEntity<Map<String, String>> constraintViolation(HttpServletRequest request) {
        // Covers @Positive/@Size validation on path variables and query params,
        // including Spring MVC's method-validation exception type.
        log.warn("{} {} returned 400 constraint violation", request.getMethod(), request.getRequestURI());
        return response(HttpStatus.BAD_REQUEST, "One or more request parameters are invalid.");
    }

    @ExceptionHandler({
            MethodArgumentTypeMismatchException.class,
            HttpMessageNotReadableException.class,
            MissingServletRequestParameterException.class
    })
    public ResponseEntity<Map<String, String>> malformedRequest(
            Exception exception,
            HttpServletRequest request) {
        // Keep parser details out of the API response; they may contain internal
        // type names or raw request values.
        log.warn("{} {} returned 400 malformed request: {}", request.getMethod(), request.getRequestURI(), safeMessage(exception));
        return response(HttpStatus.BAD_REQUEST, "The request format or parameter value is invalid.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> dataConflict(
            DataIntegrityViolationException exception,
            HttpServletRequest request) {
        log.error("{} {} database constraint violation", request.getMethod(), request.getRequestURI(), exception);
        return response(
                HttpStatus.CONFLICT,
                "The requested change conflicts with existing data.");
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> unexpected(
            Exception exception,
            HttpServletRequest request) {
        // Do not expose SQL, stack traces, ciphertext, tokens, or configuration
        // values to clients. Detailed diagnostics belong in protected server logs.
        log.error("{} {} returned 500", request.getMethod(), request.getRequestURI(), exception);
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