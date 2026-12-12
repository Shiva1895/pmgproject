package com.smarttask.projects;

import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.ProjectStatus;
import com.smarttask.common.PageResponse;
import com.smarttask.security.AccessControlService;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/projects")
public class ProjectController {
    private final ProjectService projectService;
    private final ProjectRepository projectRepo;
    private final UserRepository userRepo;
    private final AccessControlService accessControl;

    public ProjectController(
            ProjectService projectService,
            ProjectRepository projectRepo,
            UserRepository userRepo,
            AccessControlService accessControl
    ) {
        this.projectService = projectService;
        this.projectRepo = projectRepo;
        this.userRepo = userRepo;
        this.accessControl = accessControl;
    }

    public record ProjectRequest(
            @NotBlank String projectKey,
            @NotBlank String name,
            @NotBlank String description,
            String objectives,
            String projectCategory,
            String technologyStack,
            BigDecimal estimatedBudget,
            Priority priority,
            ProjectStatus status,
            LocalDate startDate,
            LocalDate deadline,
            Long projectManagerId,
            Long technicalArchitectId,
            Long clientId
    ) {}

    public record StatusBody(ProjectStatus status) {}
    public record ArchiveBody(boolean archived) {}
    public record LeadershipBody(Long projectManagerId, List<Long> technicalArchitectIds) {}
    public record AddMemberBody(Long userId, Long teamId, String projectRole) {}

    @GetMapping
    public ApiResponse<PageResponse<ProjectService.ProjectSummaryDto>> list(
            @RequestParam(required = false) ProjectStatus status,
            @RequestParam(defaultValue = "false") boolean archived,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(projectService.list(status, archived, search, page, size));
    }

    @GetMapping("/{id}")
    public ApiResponse<ProjectService.ProjectSummaryDto> get(@PathVariable Long id) {
        return ApiResponse.ok(projectService.get(id));
    }

    @GetMapping("/{id}/dashboard")
    public ApiResponse<Map<String, Object>> dashboard(@PathVariable Long id) {
        return ApiResponse.ok(projectService.getDashboard(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<ProjectService.ProjectSummaryDto> create(@Valid @RequestBody ProjectRequest req) {
        return ApiResponse.ok("Project created", projectService.create(
                req.projectKey(), req.name(), req.description(), req.objectives(),
                req.projectCategory(), req.technologyStack(), req.estimatedBudget(),
                req.priority(), req.status(), req.startDate(), req.deadline(),
                req.projectManagerId(), req.technicalArchitectId(), req.clientId(), null
        ));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    public ApiResponse<ProjectService.ProjectSummaryDto> update(@PathVariable Long id, @RequestBody ProjectRequest req) {
        return ApiResponse.ok("Project updated", projectService.update(
                id, req.name(), req.description(), req.objectives(),
                req.projectCategory(), req.technologyStack(), req.estimatedBudget(),
                req.priority(), req.status(), req.startDate(), req.deadline(),
                req.projectManagerId(), req.technicalArchitectId(), req.clientId()
        ));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    @Transactional
    public ApiResponse<ProjectService.ProjectSummaryDto> updateStatus(@PathVariable Long id, @RequestBody StatusBody body) {
        ProjectEntity p = projectRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectManagement(accessControl.currentUser(), p);
        if (body.status() == ProjectStatus.COMPLETED && !accessControl.isCeo(accessControl.currentUser())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only CEO can mark a project COMPLETED");
        }
        p.setStatus(body.status());
        return ApiResponse.ok("Project status updated", projectService.toDto(projectRepo.save(p)));
    }

    @PatchMapping("/{id}/archive")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<ProjectService.ProjectSummaryDto> archive(@PathVariable Long id, @RequestBody ArchiveBody body) {
        ProjectEntity p = projectRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        p.setArchived(body.archived());
        return ApiResponse.ok("Archive state updated", projectService.toDto(projectRepo.save(p)));
    }

    @PutMapping("/{id}/leadership")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<ProjectService.ProjectSummaryDto> assignLeadership(@PathVariable Long id, @RequestBody LeadershipBody body) {
        ProjectEntity p = projectRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        if (body.projectManagerId() != null) {
            p.setProjectManager(userRepo.findById(body.projectManagerId()).orElse(null));
        }
        if (body.technicalArchitectIds() != null && !body.technicalArchitectIds().isEmpty()) {
            p.setTechnicalArchitect(userRepo.findById(body.technicalArchitectIds().get(0)).orElse(null));
            for (Long taId : body.technicalArchitectIds()) {
                projectService.addMember(id, taId, null, "TA");
            }
        }
        return ApiResponse.ok("Leadership updated", projectService.toDto(projectRepo.save(p)));
    }

    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    public ApiResponse<Void> addMember(@PathVariable Long id, @RequestBody AddMemberBody body) {
        projectService.addMember(id, body.userId(), body.teamId(), body.projectRole());
        return ApiResponse.ok("Member added", null);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('CEO')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        projectRepo.deleteById(id);
        return ApiResponse.ok("Project deleted", null);
    }
}
