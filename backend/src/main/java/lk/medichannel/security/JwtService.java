
package lk.medichannel.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import lk.medichannel.user.User;
import lk.medichannel.user.UserRole;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;

@Service
public class JwtService {

    private static final String ACCESS_CHANNEL = "access";
    private static final String WEBSOCKET_CHANNEL = "websocket";

    private final SecretKey key;
    private final long minutes;

    public JwtService(
            @Value("${app.jwt.secret:}") String secret,
            @Value("${app.jwt.expiration-minutes:30}") long minutes
    ) {

        if (secret == null ||
                secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException(
                    "JWT_SECRET must contain at least 32 bytes"
            );
        }

        if (minutes <= 0) {
            throw new IllegalStateException(
                    "JWT expiration minutes must be greater than zero"
            );
        }

        this.key = Keys.hmacShaKeyFor(
                secret.getBytes(StandardCharsets.UTF_8)
        );

        this.minutes = minutes;
    }

    // Normal browser authentication token.
    public String create(User user) {
        return createToken(
                user,
                Duration.ofMinutes(minutes),
                ACCESS_CHANNEL
        );
    }

    // Short-lived WebSocket authentication token.
    public String createWebSocketToken(User user) {
        return createToken(
                user,
                Duration.ofMinutes(2),
                WEBSOCKET_CHANNEL
        );
    }

    private String createToken(
            User user,
            Duration lifetime,
            String channel
    ) {

        if (user == null ||
                user.getId() == null ||
                user.getRole() == null) {

            throw new IllegalArgumentException(
                    "A valid user is required to create a JWT."
            );
        }

        Instant now = Instant.now();

        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("role", user.getRole().name())
                .claim("channel", channel)
                .claim("tokenVersion", user.getTokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(lifetime)))
                .signWith(key)
                .compact();
    }

    // Parse and validate JWT signature, expiration and token version.
    public JwtPayload parse(String token) {

        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException(
                    "JWT token is required."
            );
        }

        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        Long userId = Long.valueOf(claims.getSubject());

        UserRole role = UserRole.valueOf(
                claims.get("role", String.class)
        );

        String channel = claims.get("channel", String.class);

        if (channel == null ||
                (!ACCESS_CHANNEL.equals(channel) &&
                        !WEBSOCKET_CHANNEL.equals(channel))) {

            throw new IllegalArgumentException(
                    "Invalid JWT authentication channel."
            );
        }

        Integer tokenVersion =
                claims.get("tokenVersion", Integer.class);

        if (tokenVersion == null || tokenVersion < 0) {
            throw new IllegalArgumentException(
                    "Invalid JWT token version."
            );
        }

        return new JwtPayload(
                userId,
                role,
                channel,
                tokenVersion
        );
    }

    public long maxAge() {
        return Duration.ofMinutes(minutes).toSeconds();
    }

    public record JwtPayload(
            Long userId,
            UserRole role,
            String channel,
            Integer tokenVersion
    ) {
    }
}
