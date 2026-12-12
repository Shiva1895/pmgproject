package com.smarttask.roles;

import com.smarttask.common.ApiResponse;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/v1/roles")
public class RoleController {
    private final RoleRepository roleRepo;
    private final PermissionRepository permRepo;

    public RoleController(RoleRepository roleRepo, PermissionRepository permRepo) {
        this.roleRepo = roleRepo;
        this.permRepo = permRepo;
    }

    @GetMapping
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<List<RoleEntity>> listRoles() {
        return ApiResponse.ok(roleRepo.findAll());
    }

    @GetMapping("/permissions")
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<List<PermissionEntity>> listPermissions() {
        return ApiResponse.ok(permRepo.findAll());
    }
}
