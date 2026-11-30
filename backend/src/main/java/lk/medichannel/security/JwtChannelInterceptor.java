package lk.medichannel.security;

import io.jsonwebtoken.JwtException;
import lk.medichannel.user.User;
import lk.medichannel.user.UserRepository;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.List;

/** Authenticates STOMP CONNECT and protects every subscribed session by identity. */
@Component
public class JwtChannelInterceptor implements ChannelInterceptor {
    private final JwtService jwt;
    private final UserRepository users;

    public JwtChannelInterceptor(JwtService jwt, UserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(message);
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authorization = accessor.getFirstNativeHeader("Authorization");
            if (authorization == null || !authorization.startsWith("Bearer ")) {
                throw new IllegalArgumentException("Authenticated WebSocket connection is required.");
            }
            try {
                JwtService.JwtPayload payload = jwt.parse(authorization.substring(7));
                User user = users.findById(payload.userId())
                        .filter(User::isActive)
                        .orElseThrow(() -> new IllegalArgumentException("Inactive account."));
                if (user.getRole() != payload.role()) throw new IllegalArgumentException("Invalid account role.");
                CurrentUser principal = new CurrentUser(user.getId(), user.getRole());
                accessor.setUser(new UsernamePasswordAuthenticationToken(
                        principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()))));
            } catch (JwtException | IllegalArgumentException exception) {
                throw new IllegalArgumentException("Invalid WebSocket authentication.", exception);
            }
        }
        return message;
    }
}
