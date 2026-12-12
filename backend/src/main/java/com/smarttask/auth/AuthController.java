package com.smarttask.auth;

import com.smarttask.auth.AuthRepositories.LoginHistoryRepository;
import com.smarttask.auth.AuthRepositories.UserSessionRepository;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.security.AccessControlService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;
    private final UserSessionRepository sessionRepo;
    private final LoginHistoryRepository historyRepo;
    private final AccessControlService accessControl;

    public AuthController(
            AuthService authService,
            UserSessionRepository sessionRepo,
            LoginHistoryRepository historyRepo,
            AccessControlService accessControl
    ) {
        this.authService = authService;
        this.sessionRepo = sessionRepo;
        this.historyRepo = historyRepo;
        this.accessControl = accessControl;
    }

    public record LoginRequest(@NotBlank String emailOrUsername, @NotBlank String password) {}
    public record RegisterRequest(
            @NotBlank String firstName,
            @NotBlank String lastName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 3) String username,
            @NotBlank @Size(min = 8) String password,
            String accountType,
            String designation
    ) {}
    public record RefreshRequest(@NotBlank String refreshToken) {}
    public record LogoutRequest(String refreshToken) {}
    public record ForgotRequest(@NotBlank @Email String email) {}
    public record ResetRequest(@NotBlank String token, @NotBlank @Size(min = 8) String newPassword) {}
    public record ChangePasswordRequest(@NotBlank String currentPassword, @NotBlank @Size(min = 8) String newPassword) {}

    @PostMapping("/login")
    public ApiResponse<AuthService.AuthResponse> login(@Valid @RequestBody LoginRequest req, HttpServletRequest http) {
        return ApiResponse.ok("Login successful",
                authService.login(req.emailOrUsername(), req.password(), http.getRemoteAddr(), http.getHeader("User-Agent")));
    }

    @PostMapping("/register")
    public ApiResponse<AuthService.AuthResponse> register(@Valid @RequestBody RegisterRequest req, HttpServletRequest http) {
        return ApiResponse.ok("Account registered",
                authService.register(req.firstName(), req.lastName(), req.email(), req.username(),
                        req.password(), req.accountType(), req.designation(), http.getRemoteAddr(), http.getHeader("User-Agent")));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthService.AuthResponse> refresh(@Valid @RequestBody RefreshRequest req, HttpServletRequest http) {
        return ApiResponse.ok(authService.refresh(req.refreshToken(), http.getRemoteAddr(), http.getHeader("User-Agent")));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@RequestBody(required = false) LogoutRequest req) {
        authService.logout(req != null ? req.refreshToken() : null);
        return ApiResponse.ok("Logged out", null);
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Map<String, String>> forgotPassword(@Valid @RequestBody ForgotRequest req) {
        return ApiResponse.ok(authService.forgotPassword(req.email()));
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetRequest req) {
        authService.resetPassword(req.token(), req.newPassword());
        return ApiResponse.ok("Password updated", null);
    }

    @PostMapping("/change-password")
    public ApiResponse<Void> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(accessControl.currentUser().getId(), req.currentPassword(), req.newPassword());
        return ApiResponse.ok("Password changed", null);
    }

    @GetMapping("/sessions")
    public ApiResponse<List<Map<String, Object>>> sessions() {
        Long uid = accessControl.currentUser().getId();
        var list = sessionRepo.findByUserIdAndRevokedAtIsNullOrderByLastActiveAtDesc(uid).stream()
                .map(s -> Map.<String, Object>of(
                        "id", s.getId(),
                        "deviceInfo", s.getDeviceInfo() != null ? s.getDeviceInfo() : "Browser",
                        "ipAddress", s.getIpAddress() != null ? s.getIpAddress() : "",
                        "lastActiveAt", s.getLastActiveAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @DeleteMapping("/sessions/{id}")
    public ApiResponse<Void> revokeSession(@PathVariable Long id) {
        Long uid = accessControl.currentUser().getId();
        UserSessionEntity s = sessionRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Session not found"));
        if (!s.getUser().getId().equals(uid)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Cannot revoke another user's session");
        }
        s.setRevokedAt(Instant.now());
        sessionRepo.save(s);
        return ApiResponse.ok("Session revoked", null);
    }

    @GetMapping("/login-history")
    public ApiResponse<List<LoginHistoryEntity>> loginHistory() {
        return ApiResponse.ok(historyRepo.findTop20ByUserIdOrderByCreatedAtDesc(accessControl.currentUser().getId()));
    }
}
