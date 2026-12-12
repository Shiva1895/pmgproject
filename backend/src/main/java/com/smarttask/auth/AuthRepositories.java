package com.smarttask.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface AuthRepositories {
    interface RefreshTokenRepository extends JpaRepository<RefreshTokenEntity, Long> {
        Optional<RefreshTokenEntity> findByTokenHash(String tokenHash);
        List<RefreshTokenEntity> findByUserIdAndRevokedFalse(Long userId);
    }
    interface UserSessionRepository extends JpaRepository<UserSessionEntity, Long> {
        List<UserSessionEntity> findByUserIdAndRevokedAtIsNullOrderByLastActiveAtDesc(Long userId);
    }
    interface PasswordResetTokenRepository extends JpaRepository<PasswordResetTokenEntity, Long> {
        Optional<PasswordResetTokenEntity> findByTokenHash(String tokenHash);
    }
    interface LoginHistoryRepository extends JpaRepository<LoginHistoryEntity, Long> {
        List<LoginHistoryEntity> findTop20ByUserIdOrderByCreatedAtDesc(Long userId);
    }
}
