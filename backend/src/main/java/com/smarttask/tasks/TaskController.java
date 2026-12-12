package com.smarttask.tasks;

import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.common.FileStorageService;
import com.smarttask.common.PageResponse;
import com.smarttask.security.AccessControlService;
import com.smarttask.tasks.TaskRepositories.TaskAttachmentRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/tasks")
public class TaskController {
    private final TaskService taskService;
    private final TaskRepository taskRepo;
    private final TaskAttachmentRepository attachRepo;
    private final AccessControlService accessControl;
    private final FileStorageService fileStorage;

    public TaskController(
            TaskService taskService,
            TaskRepository taskRepo,
            TaskAttachmentRepository attachRepo,
            AccessControlService accessControl,
            FileStorageService fileStorage
    ) {
        this.taskService = taskService;
        this.taskRepo = taskRepo;
        this.attachRepo = attachRepo;
        this.accessControl = accessControl;
        this.fileStorage = fileStorage;
    }

    public record CreateTaskBody(
            @NotNull Long projectId,
            Long milestoneId,
            Long teamId,
            @NotBlank String title,
            String description,
            Priority priority,
            TaskStatus status,
            BigDecimal estimatedHours,
            Instant startDate,
            Instant dueDate,
            boolean technicalTask,
            List<Long> assigneeIds
    ) {}

    public record MoveKanbanBody(@NotNull TaskStatus status, int kanbanOrder) {}
    public record ProgressBody(int progressPercentage) {}
    public record SubtaskBody(@NotBlank String title, Long assignedToId) {}
    public record ToggleSubtaskBody(boolean completed) {}
    public record DependencyBody(@NotNull Long dependsOnTaskId) {}

    @GetMapping
    public ApiResponse<PageResponse<TaskService.TaskDto>> list(
            @RequestParam(required = false) Long projectId,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) TaskStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ApiResponse.ok(taskService.list(projectId, priority, status, search, page, size));
    }

    @GetMapping("/my-tasks")
    public ApiResponse<List<TaskService.TaskDto>> myTasks() {
        return ApiResponse.ok(taskService.myTasks());
    }

    @GetMapping("/{id}")
    public ApiResponse<TaskService.TaskDto> get(@PathVariable Long id) {
        return ApiResponse.ok(taskService.get(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    public ApiResponse<TaskService.TaskDto> create(@Valid @RequestBody CreateTaskBody body) {
        return ApiResponse.ok("Task created", taskService.create(
                body.projectId(), body.milestoneId(), body.teamId(), body.title(), body.description(),
                body.priority(), body.status(), body.estimatedHours(), body.startDate(), body.dueDate(),
                body.technicalTask(), body.assigneeIds()
        ));
    }

    @PatchMapping("/{id}/status")
    public ApiResponse<TaskService.TaskDto> moveKanban(@PathVariable Long id, @Valid @RequestBody MoveKanbanBody body) {
        return ApiResponse.ok(taskService.moveKanban(id, body.status(), body.kanbanOrder()));
    }

    @PatchMapping("/{id}/progress")
    public ApiResponse<TaskService.TaskDto> updateProgress(@PathVariable Long id, @RequestBody ProgressBody body) {
        return ApiResponse.ok(taskService.updateProgress(id, body.progressPercentage()));
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<TaskService.TaskDto> submit(@PathVariable Long id) {
        return ApiResponse.ok("Submitted for review", taskService.submitForReview(id));
    }

    @PostMapping("/{id}/subtasks")
    public ApiResponse<TaskService.TaskDto> addSubtask(@PathVariable Long id, @Valid @RequestBody SubtaskBody body) {
        return ApiResponse.ok(taskService.addSubtask(id, body.title(), body.assignedToId()));
    }

    @PatchMapping("/subtasks/{subtaskId}")
    public ApiResponse<Void> toggleSubtask(@PathVariable Long subtaskId, @RequestBody ToggleSubtaskBody body) {
        taskService.toggleSubtask(subtaskId, body.completed());
        return ApiResponse.ok("Subtask updated", null);
    }

    @PostMapping("/{id}/dependencies")
    public ApiResponse<TaskService.TaskDto> addDependency(@PathVariable Long id, @Valid @RequestBody DependencyBody body) {
        return ApiResponse.ok(taskService.addDependency(id, body.dependsOnTaskId()));
    }

    @PostMapping("/{id}/attachments")
    public ApiResponse<Map<String, Object>> uploadAttachment(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        TaskAttachmentEntity att = taskService.uploadAttachment(id, file);
        return ApiResponse.ok("Attachment uploaded", Map.of(
                "id", att.getId(),
                "originalFilename", att.getOriginalFilename(),
                "fileSizeBytes", att.getFileSizeBytes(),
                "createdAt", att.getCreatedAt()
        ));
    }

    @GetMapping("/{id}/attachments")
    public ApiResponse<List<Map<String, Object>>> listAttachments(@PathVariable Long id) {
        TaskEntity task = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        var list = attachRepo.findByTaskIdOrderByCreatedAtDesc(id).stream()
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "originalFilename", a.getOriginalFilename(),
                        "fileSizeBytes", a.getFileSizeBytes(),
                        "createdAt", a.getCreatedAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @GetMapping("/attachments/{attachmentId}/download")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long attachmentId) {
        TaskAttachmentEntity att = attachRepo.findById(attachmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Attachment not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), att.getTask());
        Resource res = fileStorage.loadAsResource(att.getStoragePath());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + att.getOriginalFilename() + "\"")
                .body(res);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        TaskEntity task = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireProjectManagement(accessControl.currentUser(), task.getProject());
        taskRepo.delete(task);
        return ApiResponse.ok("Task deleted", null);
    }
}
