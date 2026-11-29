package com.quickbite.auth;

import com.quickbite.user.UserDto;
import com.quickbite.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    public record RegisterBody(@NotBlank @Size(max = 120) String fullName,
                               @NotBlank @Email @Size(max = 180) String email,
                               @NotBlank @Size(max = 25) String phone,
                               @NotBlank @Size(min = 12, max = 100) String password) {}
    public record LoginBody(@NotBlank @Email String email, @NotBlank String password) {}

    private final AuthService auth;
    private final UserRepository users;
    public AuthController(AuthService auth, UserRepository users) { this.auth = auth; this.users = users; }

    @PostMapping("/auth/register")
    public AuthService.AuthResponse register(@Valid @RequestBody RegisterBody body) {
        return auth.register(new AuthService.RegisterRequest(body.fullName(), body.email(), body.phone(), body.password()));
    }

    @PostMapping("/auth/login")
    public AuthService.AuthResponse login(@Valid @RequestBody LoginBody body) {
        return auth.login(new AuthService.LoginRequest(body.email(), body.password()));
    }

    @GetMapping("/users/me")
    public UserDto me(Authentication authentication) {
        long userId = ((JwtAuthenticationToken) authentication).getToken().getClaim("uid");
        return users.findById(userId).map(UserRepository.Account::dto)
                .orElseThrow(() -> new com.quickbite.common.ApiException(org.springframework.http.HttpStatus.NOT_FOUND, "NOT_FOUND", "Account not found."));
    }
}
