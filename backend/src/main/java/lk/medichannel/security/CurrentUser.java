package lk.medichannel.security;

import lk.medichannel.user.UserRole;

import java.security.Principal;

public record CurrentUser(Long id, UserRole role) implements Principal {

    @Override
    public String getName() {
        return String.valueOf(id);
    }
}