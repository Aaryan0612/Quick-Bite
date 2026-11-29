package com.quickbite.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

public final class CurrentUser {
    private CurrentUser() {}
    public static long id(Authentication authentication) {
        return ((JwtAuthenticationToken) authentication).getToken().getClaim("uid");
    }
}
