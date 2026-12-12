package com.smarttask.approvals;

import com.smarttask.collaboration.ActivityLogService;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.ProjectStatus;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.notifications.NotificationService;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.projects.ProjectService;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/approvals")
public class ApprovalController {
    private final TaskRepository taskRepo;
    private final ProjectRepository projectRepo;
    private final ProjectApprovalRepository approvalRepo;
    private final UserRepository userRepo;
    private final ProjectService projectService;
    private final AccessControlService accessControl;
    private final NotificationService notificationService;
    private final ActivityLogService activityLog;

    public ApprovalController(
            TaskRepository taskRepo,
            ProjectRepository projectRepo,
            ProjectApprovalRepository approvalRepo,
            UserRepository userRepo,
            ProjectService projectService,
            AccessControlService accessControl,
            NotificationService notificationService,
            ActivityLogService activityLog
    ) {
        this.taskRepo = taskRepo;
        this.projectRepo = projectRepo;
        this.approvalRepo = approvalRepo;
        this.userRepo = userRepo;
        this.projectService = projectService;
        this.accessControl = accessControl;
        this.notificationService = notificationService;
        this.activityLog = activityLog;
    }

    public record DecideTaskRequest(boolean approved, String remarks) {}
    public record DecideProjectStageRequest(String stage, String decision, String remarks) {}

    @GetMapping("/pending")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    public ApiResponse<Map<String, Object>> pending() {
        UserPrincipal current = accessControl.currentUser();
        List<Map<String, Object>> tasks = taskRepo.findByStatus(TaskStatus.IN_REVIEW).stream()
                .filter(t -> accessControl.canAccessProject(current, t.getProject()))
                .map(t -> Map.<String, Object>of(
                        "id", t.getId(),
                        "taskKey", t.getTaskKey(),
                        "title", t.getTitle(),
                        "status", t.getStatus().name(),
                        "projectName", t.getProject().getName()
                )).toList();

        List<Map<String, Object>> projects = projectRepo.findByArchivedFalse().stream()
                .filter(p -> p.getStatus() == ProjectStatus.UNDER_REVIEW || (current.hasRole(RoleName.CEO) && p.getStatus() == ProjectStatus.IN_PROGRESS))
                .filter(p -> accessControl.canAccessProject(current, p))
                .map(p -> Map.<String, Object>of(
                        "id", p.getId(),
                        "projectKey", p.getProjectKey(),
                        "name", p.getName(),
                        "status", p.getStatus().name()
                )).toList();

        return ApiResponse.ok(Map.of("tasks", tasks, "projects", projects));
    }

    @PostMapping("/tasks/{taskId}/decide")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    @Transactional
    public ApiResponse<Map<String, Object>> decideTask(@PathVariable Long taskId, @RequestBody DecideTaskRequest req) {
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskReviewPermission(accessControl.currentUser(), task);
        UserEntity reviewer = userRepo.findById(accessControl.currentUser().getId()).orElse(null);

        if (req.approved()) {
            task.setStatus(TaskStatus.COMPLETED);
            task.setProgressPercentage(100);
            task.setCompletedAt(Instant.now());
        } else {
            task.setStatus(TaskStatus.IN_PROGRESS);
        }
        task.setReviewedBy(reviewer);
        taskRepo.save(task);
        projectService.recalculateProgress(task.getProject().getId());

        task.getAssignees().forEach(a -> notificationService.notifyUser(
                a.getUser(), "APPROVAL",
                req.approved() ? "Task Approved" : "Task Returned for Rework",
                task.getTaskKey() + " — " + task.getTitle(),
                "TASK", task.getId()
        ));
        activityLog.log(reviewer, "TASK", task.getId(), req.approved() ? "TASK_APPROVED" : "TASK_REJECTED", req.remarks());
        return ApiResponse.ok("Task review decision saved", Map.of("id", task.getId(), "status", task.getStatus().name()));
    }

    @PostMapping("/projects/{projectId}/stage-decide")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT')")
    @Transactional
    public ApiResponse<ProjectService.ProjectSummaryDto> decideProjectStage(
            @PathVariable Long projectId,
            @RequestBody DecideProjectStageRequest req
    ) {
        ProjectEntity project = projectRepo.findById(projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireProjectAccess(current, project);

        if ("CEO_COMPLETION_APPROVAL".equals(req.stage()) && !accessControl.isCeo(current)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Only CEO can grant final completion approval");
        }

        UserEntity approver = userRepo.findById(current.getId()).orElse(null);
        ProjectApprovalEntity approval = new ProjectApprovalEntity();
        approval.setProject(project);
        approval.setStage(req.stage());
        approval.setApprover(approver);
        approval.setDecision(req.decision());
        approval.setRemarks(req.remarks());
        approval.setDecidedAt(Instant.now());
        approvalRepo.save(approval);

        if ("APPROVED".equals(req.decision())) {
            if ("CEO_COMPLETION_APPROVAL".equals(req.stage())) {
                project.setStatus(ProjectStatus.COMPLETED);
                project.setProgressPercentage(100);
                project.setCompletedAt(Instant.now());
            } else {
                project.setStatus(ProjectStatus.UNDER_REVIEW);
            }
            projectRepo.save(project);
        }
        activityLog.log(approver, "PROJECT", projectId, "PROJECT_STAGE_" + req.decision(), req.stage());
        return ApiResponse.ok("Approval stage recorded", projectService.toDto(project));
    }
}
