package com.smarttask.milestones;

import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.MilestoneStatus;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/milestones")
public class MilestoneController {
    private final MilestoneRepository milestoneRepo;
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final AccessControlService accessControl;

    public MilestoneController(
            MilestoneRepository milestoneRepo,
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            AccessControlService accessControl
    ) {
        this.milestoneRepo = milestoneRepo;
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.accessControl = accessControl;
    }

    public record MilestoneDto(
            Long id, Long projectId, String projectName, String title, String description,
            Long ownerId, String ownerName, LocalDate dueDate, MilestoneStatus status,
            int progressPercentage, int taskCount, int completedTaskCount
    ) {}

    public record CreateMilestoneRequest(@NotNull Long projectId, @NotBlank String title, String description, LocalDate dueDate) {}
    public record StatusRequest(@NotNull MilestoneStatus status) {}

    @GetMapping("/project/{projectId}")
    public ApiResponse<List<MilestoneDto>> listByProject(@PathVariable Long projectId) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), p);
        return ApiResponse.ok(milestoneRepo.findByProjectIdOrderByDueDateAsc(projectId).stream().map(this::toDto).toList());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    @Transactional
    public ApiResponse<MilestoneDto> create(@Valid @RequestBody CreateMilestoneRequest req) {
        ProjectEntity p = projectRepo.findById(req.projectId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectManagement(accessControl.currentUser(), p);
        MilestoneEntity m = new MilestoneEntity();
        m.setProject(p);
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setDueDate(req.dueDate());
        return ApiResponse.ok("Milestone created", toDto(milestoneRepo.save(m)));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    @Transactional
    public ApiResponse<MilestoneDto> updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        MilestoneEntity m = milestoneRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Milestone not found"));
        accessControl.requireProjectManagement(accessControl.currentUser(), m.getProject());
        m.setStatus(req.status());
        if (req.status() == MilestoneStatus.COMPLETED) m.setProgressPercentage(100);
        return ApiResponse.ok("Milestone updated", toDto(milestoneRepo.save(m)));
    }

    private MilestoneDto toDto(MilestoneEntity m) {
        List<TaskEntity> tasks = taskRepo.findByProjectId(m.getProject().getId()).stream()
                .filter(t -> t.getMilestone() != null && t.getMilestone().getId().equals(m.getId()))
                .toList();
        int done = (int) tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        int pct = tasks.isEmpty() ? m.getProgressPercentage() : (int) Math.round((done * 100.0) / tasks.size());
        return new MilestoneDto(
                m.getId(), m.getProject().getId(), m.getProject().getName(), m.getTitle(), m.getDescription(),
                m.getOwner() != null ? m.getOwner().getId() : null,
                m.getOwner() != null ? m.getOwner().getFullName() : null,
                m.getDueDate(), m.getStatus(), pct, tasks.size(), done
        );
    }
}
