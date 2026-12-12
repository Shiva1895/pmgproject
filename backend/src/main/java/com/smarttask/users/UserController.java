package com.smarttask.users;

import com.smarttask.collaboration.ActivityLogService;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.FileStorageService;
import com.smarttask.common.PageResponse;
import com.smarttask.departments.DepartmentRepository;
import com.smarttask.roles.RoleEntity;
import com.smarttask.roles.RoleRepository;
import com.smarttask.security.AccessControlService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final DepartmentRepository deptRepo;
    private final PasswordEncoder passwordEncoder;
    private final AccessControlService accessControl;
    private final FileStorageService fileStorage;
    private final ActivityLogService activityLog;

    public UserController(
            UserRepository userRepo,
            RoleRepository roleRepo,
            DepartmentRepository deptRepo,
            PasswordEncoder passwordEncoder,
            AccessControlService accessControl,
            FileStorageService fileStorage,
            ActivityLogService activityLog
    ) {
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.deptRepo = deptRepo;
        this.passwordEncoder = passwordEncoder;
        this.accessControl = accessControl;
        this.fileStorage = fileStorage;
        this.activityLog = activityLog;
    }

    @GetMapping("/me")
    public ApiResponse<UserMapper.UserSummaryDto> me() {
        UserEntity user = userRepo.findById(accessControl.currentUser().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        return ApiResponse.ok(UserMapper.toDto(user));
    }

    public record UpdateMeRequest(String firstName, String lastName, String designation, String phone, List<String> skills) {}

    @PutMapping("/me")
    @Transactional
    public ApiResponse<UserMapper.UserSummaryDto> updateMe(@RequestBody UpdateMeRequest req) {
        UserEntity user = userRepo.findById(accessControl.currentUser().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (req.firstName() != null && !req.firstName().isBlank()) user.setFirstName(req.firstName().trim());
        if (req.lastName() != null && !req.lastName().isBlank()) user.setLastName(req.lastName().trim());
        if (req.designation() != null) user.setDesignation(req.designation().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        if (req.skills() != null) user.setSkills(String.join(",", req.skills()));
        return ApiResponse.ok("Profile updated", UserMapper.toDto(userRepo.save(user)));
    }

    @PostMapping("/me/avatar")
    @Transactional
    public ApiResponse<UserMapper.UserSummaryDto> uploadAvatar(@RequestParam("file") MultipartFile file) {
        UserEntity user = userRepo.findById(accessControl.currentUser().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        var stored = fileStorage.store(file, "avatars", true);
        user.setAvatarUrl("/uploads/avatars/" + stored.storedFilename());
        return ApiResponse.ok("Avatar uploaded", UserMapper.toDto(userRepo.save(user)));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    public ApiResponse<PageResponse<UserMapper.UserSummaryDto>> list(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "30") int size
    ) {
        String q = (search == null || search.isBlank()) ? null : search.trim();
        var result = userRepo.searchUsers(q, PageRequest.of(page, Math.min(size, 100)));
        return ApiResponse.ok(PageResponse.from(result, UserMapper::toDto));
    }

    public record CreateUserRequest(
            @NotBlank String firstName,
            @NotBlank String lastName,
            @NotBlank @Email String email,
            @NotBlank String username,
            @NotBlank @Size(min = 8) String password,
            String designation,
            Long departmentId,
            List<String> roles
    ) {}

    @PostMapping
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<UserMapper.UserSummaryDto> create(@Valid @RequestBody CreateUserRequest req) {
        if (userRepo.existsByEmailIgnoreCase(req.email())) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        if (userRepo.existsByUsernameIgnoreCase(req.username())) {
            throw new ApiException(HttpStatus.CONFLICT, "Username already taken");
        }
        UserEntity u = new UserEntity();
        u.setFirstName(req.firstName().trim());
        u.setLastName(req.lastName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setUsername(req.username().trim().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setDesignation(req.designation());
        u.setEmailVerified(true);
        if (req.departmentId() != null) {
            deptRepo.findById(req.departmentId()).ifPresent(u::setDepartment);
        }
        Set<RoleEntity> roles = new HashSet<>();
        List<String> roleNames = (req.roles() == null || req.roles().isEmpty()) ? List.of("TEAM_MEMBER") : req.roles();
        for (String rn : roleNames) {
            roleRepo.findByName(rn).ifPresent(roles::add);
        }
        u.setRoles(roles);
        UserEntity saved = userRepo.save(u);
        UserEntity actor = userRepo.findById(accessControl.currentUser().getId()).orElse(null);
        activityLog.log(actor, "USER", saved.getId(), "USER_CREATED", "Created user " + saved.getEmail());
        return ApiResponse.ok("User created", UserMapper.toDto(saved));
    }

    public record StatusRequest(Boolean active, Boolean suspended, String suspendedReason) {}

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<UserMapper.UserSummaryDto> updateStatus(@PathVariable Long id, @RequestBody StatusRequest req) {
        UserEntity u = userRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (u.getId().equals(accessControl.currentUser().getId()) && Boolean.FALSE.equals(req.active())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "You cannot deactivate your own executive account");
        }
        if (req.active() != null) u.setActive(req.active());
        if (req.suspended() != null) u.setSuspended(req.suspended());
        if (req.suspendedReason() != null) u.setSuspendedReason(req.suspendedReason());
        return ApiResponse.ok("Account status updated", UserMapper.toDto(userRepo.save(u)));
    }

    public record AssignRolesRequest(List<String> roles) {}

    @PutMapping("/{id}/roles")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<UserMapper.UserSummaryDto> assignRoles(@PathVariable Long id, @RequestBody AssignRolesRequest req) {
        UserEntity u = userRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        Set<RoleEntity> nextRoles = new HashSet<>();
        for (String rn : req.roles()) {
            RoleEntity r = roleRepo.findByName(rn)
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Unknown role: " + rn));
            nextRoles.add(r);
        }
        u.setRoles(nextRoles);
        UserEntity actor = userRepo.findById(accessControl.currentUser().getId()).orElse(null);
        activityLog.log(actor, "USER", u.getId(), "ROLES_UPDATED", "Assigned roles: " + req.roles());
        return ApiResponse.ok("Roles updated", UserMapper.toDto(userRepo.save(u)));
    }
}
