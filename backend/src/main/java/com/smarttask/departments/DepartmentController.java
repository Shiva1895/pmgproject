package com.smarttask.departments;

import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.teams.TeamRepository;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/departments")
public class DepartmentController {
    private final DepartmentRepository deptRepo;
    private final TeamRepository teamRepo;
    private final UserRepository userRepo;

    public DepartmentController(DepartmentRepository deptRepo, TeamRepository teamRepo, UserRepository userRepo) {
        this.deptRepo = deptRepo;
        this.teamRepo = teamRepo;
        this.userRepo = userRepo;
    }

    public record DepartmentDto(Long id, String code, String name, String description, Long headUserId, String headUserName, int teamCount, int memberCount) {}
    public record CreateDepartmentRequest(@NotBlank String code, @NotBlank String name, String description, Long headUserId) {}

    @GetMapping
    public ApiResponse<List<DepartmentDto>> list() {
        var list = deptRepo.findAll().stream().map(this::toDto).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<DepartmentDto> create(@Valid @RequestBody CreateDepartmentRequest req) {
        if (deptRepo.existsByCodeIgnoreCase(req.code())) {
            throw new ApiException(HttpStatus.CONFLICT, "Department code already exists");
        }
        DepartmentEntity d = new DepartmentEntity();
        d.setCode(req.code().trim().toUpperCase());
        d.setName(req.name().trim());
        d.setDescription(req.description());
        d.setHeadUserId(req.headUserId());
        return ApiResponse.ok("Department created", toDto(deptRepo.save(d)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<DepartmentDto> update(@PathVariable Long id, @RequestBody CreateDepartmentRequest req) {
        DepartmentEntity d = deptRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Department not found"));
        if (req.name() != null && !req.name().isBlank()) d.setName(req.name().trim());
        if (req.description() != null) d.setDescription(req.description());
        if (req.headUserId() != null) d.setHeadUserId(req.headUserId());
        return ApiResponse.ok("Department updated", toDto(deptRepo.save(d)));
    }

    private DepartmentDto toDto(DepartmentEntity d) {
        var teams = teamRepo.findByDepartmentId(d.getId());
        int members = teams.stream().mapToInt(t -> t.getMembers().size()).sum();
        String headName = d.getHeadUserId() == null ? null :
                userRepo.findById(d.getHeadUserId()).map(u -> u.getFullName()).orElse(null);
        return new DepartmentDto(d.getId(), d.getCode(), d.getName(), d.getDescription(), d.getHeadUserId(), headName, teams.size(), members);
    }
}
