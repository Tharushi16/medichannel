package lk.medichannel.time;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.DateTimeException;
import java.time.ZoneId;

/** Provides the configured hospital timezone and validates user IANA timezone preferences. */
@Component
public class TimeZoneService {

    private final ZoneId businessZone;

    public TimeZoneService(@Value("${app.business-time-zone:Asia/Colombo}") String businessTimeZone) {
        this.businessZone = parse(businessTimeZone, "Configured business timezone is invalid.");
    }

    /** Returns the hospital timezone used for session dates, cutoffs, and manager reports. */
    public ZoneId businessZone() {
        return businessZone;
    }

    /** Validates and normalizes a browser-supplied IANA timezone identifier. */
    public String validateUserZone(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Timezone is required.");
        }
        try {
            return ZoneId.of(value.trim()).getId();
        } catch (DateTimeException exception) {
            throw new IllegalArgumentException("Timezone is not a valid IANA timezone.", exception);
        }
    }

    private ZoneId parse(String value, String message) {
        try {
            return ZoneId.of(value);
        } catch (DateTimeException exception) {
            throw new IllegalStateException(message, exception);
        }
    }
}
