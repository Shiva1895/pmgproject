package com.smarttask.auth;

import com.smarttask.auth.AuthRepositories.*;
import com.smarttask.common.ApiException;
import com.smarttask.roles.RoleEntity;
import com.smarttask.roles.RoleRepository;
import com.smarttask.security.JwtTokenProvider;
import com.smarttask.security.UserPrincipal;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserMapper;
import com.smarttask.users.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final RefreshTokenRepository refreshRepo;
    private final UserSessionRepository sessionRepo;
    private final PasswordResetTokenRepository resetRepo;
    private final LoginHistoryRepository historyRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtProvider;
    private final long refreshExpirationMs;

    public AuthService(
            UserRepository userRepo,
            RoleRepository roleRepo,
            RefreshTokenRepository refreshRepo,
            UserSessionRepository sessionRepo,
            PasswordResetTokenRepository resetRepo,
            LoginHistoryRepository historyRepo,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtProvider,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.refreshRepo = refreshRepo;
        this.sessionRepo = sessionRepo;
        this.resetRepo = resetRepo;
        this.historyRepo = historyRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtProvider = jwtProvider;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            long expiresInMs,
            UserMapper.UserSummaryDto user
    ) {}

    @Transactional
    public AuthResponse login(String emailOrUsername, String password, String ip, String userAgent) {
        UserEntity user = userRepo.findByEmailIgnoreCase(emailOrUsername.trim())
                .or(() -> userRepo.findByUsernameIgnoreCase(emailOrUsername.trim()))
                .orElse(null);

        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            recordLogin(user != null ? user.getId() : null, emailOrUsername, ip, userAgent, false, "Invalid credentials");
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email/username or password");
        }
        if (!user.isActive() || user.isSuspended()) {
            recordLogin(user.getId(), emailOrUsername, ip, userAgent, false, user.isSuspended() ? "Suspended" : "Inactive");
            throw new ApiException(HttpStatus.FORBIDDEN, user.isSuspended() ? "Account is suspended" : "Account is inactive");
        }

        user.setLastLoginAt(Instant.now());
        userRepo.save(user);
        recordLogin(user.getId(), emailOrUsername, ip, userAgent, true, null);
        return issueTokens(user, ip, userAgent);
    }

    @Transactional
    public AuthResponse register(
            String firstName, String lastName, String email, String username,
            String password, String accountType, String designation, String ip, String userAgent
    ) {
        if (userRepo.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (userRepo.existsByUsernameIgnoreCase(username)) {
            throw new ApiException(HttpStatus.CONFLICT, "Username already taken");
        }
        String roleName = "CLIENT".equalsIgnoreCase(accountType) ? "CLIENT" : "TEAM_MEMBER";
        RoleEntity role = roleRepo.findByName(roleName)
                .orElseThrow(() -> new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Default role missing"));

        UserEntity user = new UserEntity();
        user.setFirstName(firstName.trim());
        user.setLastName(lastName.trim());
        user.setEmail(email.trim().toLowerCase());
        user.setUsername(username.trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setDesignation(designation);
        user.setRoles(Set.of(role));
        user = userRepo.save(user);
        return issueTokens(user, ip, userAgent);
    }

    @Transactional
    public AuthResponse refresh(String rawRefreshToken, String ip, String userAgent) {
        String hash = sha256(rawRefreshToken);
        RefreshTokenEntity token = refreshRepo.findByTokenHash(hash)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));
        if (token.isRevoked() || token.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Refresh token expired or revoked");
        }
        UserEntity user = token.getUser();
        if (!user.isActive() || user.isSuspended()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Account inactive or suspended");
        }
        String newRawRefresh = UUID.randomUUID() + "." + UUID.randomUUID();
        String newHash = sha256(newRawRefresh);
        token.setRevoked(true);
        token.setRevokedAt(Instant.now());
        token.setReplacedByTokenHash(newHash);
        refreshRepo.save(token);

        RefreshTokenEntity next = new RefreshTokenEntity();
        next.setUser(user);
        next.setSession(token.getSession());
        next.setTokenHash(newHash);
        next.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshRepo.save(next);

        UserPrincipal principal = new UserPrincipal(user);
        return new AuthResponse(
                jwtProvider.generateAccessToken(principal),
                newRawRefresh,
                "Bearer",
                jwtProvider.getAccessExpirationMs(),
                UserMapper.toDto(user)
        );
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) return;
        refreshRepo.findByTokenHash(sha256(rawRefreshToken)).ifPresent(t -> {
            t.setRevoked(true);
            t.setRevokedAt(Instant.now());
            refreshRepo.save(t);
            if (t.getSession() != null) {
                t.getSession().setRevokedAt(Instant.now());
                sessionRepo.save(t.getSession());
            }
        });
    }

    @Transactional
    public Map<String, String> forgotPassword(String email) {
        UserEntity user = userRepo.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null) {
            return Map.of("message", "If an account exists for that email, reset instructions have been generated.");
        }
        String rawToken = UUID.randomUUID().toString();
        PasswordResetTokenEntity entity = new PasswordResetTokenEntity();
        entity.setUser(user);
        entity.setTokenHash(sha256(rawToken));
        entity.setExpiresAt(Instant.now().plusSeconds(1800));
        resetRepo.save(entity);
        return Map.of(
                "message", "Password reset token generated.",
                "resetTokenPreview", rawToken
        );
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        PasswordResetTokenEntity entity = resetRepo.findByTokenHash(sha256(rawToken))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Invalid reset token"));
        if (entity.getUsedAt() != null || entity.getExpiresAt().isBefore(Instant.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Reset token expired or already used");
        }
        UserEntity user = entity.getUser();
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(user);
        entity.setUsedAt(Instant.now());
        resetRepo.save(entity);
        refreshRepo.findByUserIdAndRevokedFalse(user.getId()).forEach(rt -> {
            rt.setRevoked(true);
            rt.setRevokedAt(Instant.now());
            refreshRepo.save(rt);
        });
    }

    @Transactional
    public void changePassword(Long userId, String currentPassword, String newPassword) {
        UserEntity user = userRepo.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (!passwordEncoder.matches(currentPassword, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(passwordEncoder.encode(newPassword));
        userRepo.save(user);
    }

    private AuthResponse issueTokens(UserEntity user, String ip, String userAgent) {
        UserSessionEntity session = new UserSessionEntity();
        session.setUser(user);
        session.setSessionTokenId(UUID.randomUUID().toString());
        session.setIpAddress(ip);
        session.setDeviceInfo(userAgent != null ? userAgent.substring(0, Math.min(200, userAgent.length())) : "Web");
        session = sessionRepo.save(session);

        String rawRefresh = UUID.randomUUID() + "." + UUID.randomUUID();
        RefreshTokenEntity rt = new RefreshTokenEntity();
        rt.setUser(user);
        rt.setSession(session);
        rt.setTokenHash(sha256(rawRefresh));
        rt.setExpiresAt(Instant.now().plusMillis(refreshExpirationMs));
        refreshRepo.save(rt);

        UserPrincipal principal = new UserPrincipal(user);
        return new AuthResponse(
                jwtProvider.generateAccessToken(principal),
                rawRefresh,
                "Bearer",
                jwtProvider.getAccessExpirationMs(),
                UserMapper.toDto(user)
        );
    }

    private void recordLogin(Long userId, String email, String ip, String ua, boolean success, String reason) {
        LoginHistoryEntity h = new LoginHistoryEntity();
        h.setUserId(userId);
        h.setEmailAttempted(email);
        h.setIpAddress(ip);
        h.setUserAgent(ua != null ? ua.substring(0, Math.min(200, ua.length())) : null);
        h.setSuccess(success);
        h.setFailureReason(reason);
        historyRepo.save(h);
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
