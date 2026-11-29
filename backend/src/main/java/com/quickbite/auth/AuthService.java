package com.quickbite.auth;

import com.quickbite.common.ApiException;
import com.quickbite.user.UserDto;
import com.quickbite.user.UserRepository;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
    public record RegisterRequest(String fullName, String email, String phone, String password) {}
    public record LoginRequest(String email, String password) {}
    public record AuthResponse(String accessToken, String tokenType, long expiresInSeconds, UserDto user) {}

    private final UserRepository users;
    private final PasswordEncoder passwords;
    private final JwtEncoder jwtEncoder;
    private final long expirationSeconds;

    public AuthService(UserRepository users, PasswordEncoder passwords, JwtEncoder jwtEncoder,
                       @Value("${app.jwt.expiration-seconds}") long expirationSeconds) {
        this.users = users; this.passwords = passwords; this.jwtEncoder = jwtEncoder;
        this.expirationSeconds = expirationSeconds;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.findByEmail(email).isPresent()) throw ApiException.conflict("Email is already registered.");
        UserRepository.Account account;
        try {
            account = users.create(request.fullName().trim(), email, request.phone().trim(),
                    passwords.encode(request.password()), "CUSTOMER");
        } catch (DuplicateKeyException ex) {
            throw ApiException.conflict("Email is already registered.");
        }
        return issue(account);
    }

    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        UserRepository.Account account = users.findByEmail(email).orElseThrow(ApiException::unauthorized);
        if (!account.active() || !passwords.matches(request.password(), account.passwordHash())) throw ApiException.unauthorized();
        return issue(account);
    }

    private AuthResponse issue(UserRepository.Account account) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder().issuer("quickbite")
                .issuedAt(now).expiresAt(now.plusSeconds(expirationSeconds))
                .subject(account.email()).claim("uid", account.id())
                .claim("roles", List.of(account.role())).build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).type("JWT").build();
        String token = jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
        return new AuthResponse(token, "Bearer", expirationSeconds, account.dto());
    }
}
