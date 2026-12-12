package com.smarttask.users;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;

public class UserMapper {
    public record UserSummaryDto(
            Long id,
            String email,
            String username,
            String firstName,
            String lastName,
            String fullName,
            String designation,
            Long departmentId,
            String departmentName,
            List<String> skills,
            String phone,
            String avatarUrl,
            List<String> roles,
            List<String> permissions,
            boolean active,
            boolean suspended,
            boolean emailVerified,
            Instant lastLoginAt
    ) {}

    public static UserSummaryDto toDto(UserEntity u) {
        List<String> skills = (u.getSkills() == null || u.getSkills().isBlank())
                ? List.of()
                : Arrays.stream(u.getSkills().split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        List<String> roles = u.getRoles().stream().map(r -> r.getName()).sorted().toList();
        List<String> permissions = u.getRoles().stream()
                .flatMap(r -> r.getPermissions().stream())
                .map(p -> p.getCode())
                .distinct()
                .sorted()
                .toList();
        return new UserSummaryDto(
                u.getId(),
                u.getEmail(),
                u.getUsername(),
                u.getFirstName(),
                u.getLastName(),
                u.getFullName(),
                u.getDesignation(),
                u.getDepartment() != null ? u.getDepartment().getId() : null,
                u.getDepartment() != null ? u.getDepartment().getName() : null,
                skills,
                u.getPhone(),
                u.getAvatarUrl(),
                roles,
                permissions,
                u.isActive(),
                u.isSuspended(),
                u.isEmailVerified(),
                u.getLastLoginAt()
        );
    }
}
