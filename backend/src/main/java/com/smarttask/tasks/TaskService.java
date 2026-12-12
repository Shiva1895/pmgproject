package com.smarttask.tasks;

import com.smarttask.collaboration.ActivityLogService;
import com.smarttask.collaboration.CollaborationRepositories.TaskCommentRepository;
import com.smarttask.common.ApiException;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.common.FileStorageService;
import com.smarttask.common.PageResponse;
import com.smarttask.milestones.MilestoneRepository;
import com.smarttask.notifications.NotificationService;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.projects.ProjectService;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskRepositories.*;
import com.smarttask.teams.TeamRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Service
public class TaskService {
    private final TaskRepository taskRepo;
    private final ProjectRepository projectRepo;
    private final MilestoneRepository milestoneRepo;
    private final TeamRepository teamRepo;
    private final UserRepository userRepo;
    private final SubtaskRepository subtaskRepo;
    private final TaskDependencyRepository depRepo;
    private final TaskAttachmentRepository attachRepo;
    private final TaskCommentRepository commentRepo;
    private final ProjectService projectService;
    private final AccessControlService accessControl;
    private final NotificationService notificationService;
    private final ActivityLogService activityLog;
    private final FileStorageService fileStorage;

    public TaskService(
            TaskRepository taskRepo,
            ProjectRepository projectRepo,
            MilestoneRepository milestoneRepo,
            TeamRepository teamRepo,
            UserRepository userRepo,
            SubtaskRepository subtaskRepo,
            TaskDependencyRepository depRepo,
            TaskAttachmentRepository attachRepo,
            TaskCommentRepository commentRepo,
            ProjectService projectService,
            AccessControlService accessControl,
            NotificationService notificationService,
            ActivityLogService activityLog,
            FileStorageService fileStorage
    ) {
        this.taskRepo = taskRepo;
        this.projectRepo = projectRepo;
        this.milestoneRepo = milestoneRepo;
        this.teamRepo = teamRepo;
        this.userRepo = userRepo;
        this.subtaskRepo = subtaskRepo;
        this.depRepo = depRepo;
        this.attachRepo = attachRepo;
        this.commentRepo = commentRepo;
        this.projectService = projectService;
        this.accessControl = accessControl;
        this.notificationService = notificationService;
        this.activityLog = activityLog;
        this.fileStorage = fileStorage;
    }

    public record AssigneeDto(Long userId, String fullName, String avatarUrl, String assignmentType) {}
    public record SubtaskDto(Long id, String title, boolean completed, Long assignedToId, String assignedToName, int sortOrder) {}
    public record TaskDto(
            Long id, String taskKey, Long projectId, String projectKey, String projectName,
            Long milestoneId, String milestoneTitle, Long teamId, String teamName,
            String title, String description, TaskStatus status, Priority priority,
            int progressPercentage, BigDecimal estimatedHours, BigDecimal actualHours,
            Instant startDate, Instant dueDate, boolean overdue, int kanbanOrder, boolean technicalTask,
            List<AssigneeDto> assignees, List<SubtaskDto> subtasks, List<Long> dependencyIds,
            long commentCount, long attachmentCount, Instant createdAt, Instant updatedAt
    ) {}

    public TaskDto toDto(TaskEntity t) {
        var assignees = t.getAssignees().stream().map(a -> new AssigneeDto(
                a.getUser().getId(), a.getUser().getFullName(), a.getUser().getAvatarUrl(), a.getAssignmentType()
        )).toList();
        var subtasks = t.getSubtasks().stream().map(s -> new SubtaskDto(
                s.getId(), s.getTitle(), s.isCompleted(),
                s.getAssignedTo() != null ? s.getAssignedTo().getId() : null,
                s.getAssignedTo() != null ? s.getAssignedTo().getFullName() : null,
                s.getSortOrder()
        )).toList();
        var depIds = depRepo.findByTaskId(t.getId()).stream().map(TaskDependencyEntity::getDependsOnTaskId).toList();
        return new TaskDto(
                t.getId(), t.getTaskKey(), t.getProject().getId(), t.getProject().getProjectKey(), t.getProject().getName(),
                t.getMilestone() != null ? t.getMilestone().getId() : null,
                t.getMilestone() != null ? t.getMilestone().getTitle() : null,
                t.getTeam() != null ? t.getTeam().getId() : null,
                t.getTeam() != null ? t.getTeam().getName() : null,
                t.getTitle(), t.getDescription(), t.getStatus(), t.getPriority(),
                t.getProgressPercentage(), t.getEstimatedHours(), t.getActualHours(),
                t.getStartDate(), t.getDueDate(), t.isOverdue(), t.getKanbanOrder(), t.isTechnicalTask(),
                assignees, subtasks, depIds,
                commentRepo.countByTaskId(t.getId()),
                attachRepo.findByTaskIdOrderByCreatedAtDesc(t.getId()).size(),
                t.getCreatedAt(), t.getUpdatedAt()
        );
    }

    public PageResponse<TaskDto> list(Long projectId, Priority priority, TaskStatus status, String search, int page, int size) {
        UserPrincipal current = accessControl.currentUser();
        Long scopeUser = accessControl.isCeo(current) ? null : current.getId();
        String q = (search == null || search.isBlank()) ? null : search.trim();
        var res = taskRepo.findScopedTasks(scopeUser, projectId, priority, status, q, PageRequest.of(page, Math.min(size, 100)));
        return PageResponse.from(res, this::toDto);
    }

    public List<TaskDto> myTasks() {
        return taskRepo.findByAssigneeUserId(accessControl.currentUser().getId()).stream().map(this::toDto).toList();
    }

    public TaskDto get(Long id) {
        TaskEntity t = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), t);
        return toDto(t);
    }

    @Transactional
    public TaskDto create(
            Long projectId, Long milestoneId, Long teamId, String title, String description,
            Priority priority, TaskStatus status, BigDecimal estimatedHours, Instant startDate, Instant dueDate,
            boolean technicalTask, List<Long> assigneeIds
    ) {
        ProjectEntity project = projectRepo.findById(projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireProjectAccess(current, project);
        if (current.hasRole(RoleName.TEAM_MEMBER) || current.hasRole(RoleName.CLIENT)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Insufficient permissions to create tasks");
        }
        UserEntity actor = userRepo.findById(current.getId()).orElse(null);

        long nextNum = taskRepo.countByProjectId(projectId) + 1;
        TaskEntity task = new TaskEntity();
        task.setTaskKey(project.getProjectKey() + "-T" + nextNum + "-" + (System.currentTimeMillis() % 100));
        task.setProject(project);
        if (milestoneId != null) task.setMilestone(milestoneRepo.findById(milestoneId).orElse(null));
        if (teamId != null) task.setTeam(teamRepo.findById(teamId).orElse(null));
        task.setTitle(title.trim());
        task.setDescription(description);
        task.setPriority(priority != null ? priority : Priority.MEDIUM);
        task.setStatus(status != null ? status : TaskStatus.TODO);
        task.setEstimatedHours(estimatedHours);
        task.setStartDate(startDate);
        task.setDueDate(dueDate);
        task.setTechnicalTask(technicalTask);
        task.setCreatedBy(actor);

        TaskEntity saved = taskRepo.save(task);
        if (assigneeIds != null) {
            boolean primary = true;
            for (Long uid : assigneeIds) {
                UserEntity assignee = userRepo.findById(uid).orElse(null);
                if (assignee != null) {
                    TaskAssigneeEntity ta = new TaskAssigneeEntity();
                    ta.setTask(saved);
                    ta.setUser(assignee);
                    ta.setAssignmentType(primary ? "PRIMARY" : "COLLABORATOR");
                    saved.getAssignees().add(ta);
                    primary = false;
                    notificationService.notifyUser(assignee, "TASK_ASSIGNED",
                            "New Task Assigned", saved.getTaskKey() + ": " + saved.getTitle(), "TASK", saved.getId());
                }
            }
            saved = taskRepo.save(saved);
        }
        projectService.recalculateProgress(projectId);
        activityLog.log(actor, "TASK", saved.getId(), "TASK_CREATED", saved.getTaskKey() + " " + saved.getTitle());
        return toDto(saved);
    }

    @Transactional
    public TaskDto moveKanban(Long id, TaskStatus status, int kanbanOrder) {
        TaskEntity task = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireTaskAccess(current, task);

        // Only leadership roles can move directly to COMPLETED
        if (status == TaskStatus.COMPLETED
                && current.hasRole(RoleName.TEAM_MEMBER)
                && !current.hasRole(RoleName.TEAM_LEADER)
                && !current.hasRole(RoleName.PROJECT_MANAGER)
                && !current.hasRole(RoleName.CEO)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Team members must submit tasks to IN_REVIEW for leader approval");
        }
        task.setStatus(status);
        task.setKanbanOrder(kanbanOrder);
        if (status == TaskStatus.COMPLETED) {
            task.setProgressPercentage(100);
            task.setCompletedAt(Instant.now());
        }
        TaskEntity saved = taskRepo.save(task);
        projectService.recalculateProgress(task.getProject().getId());
        return toDto(saved);
    }

    @Transactional
    public TaskDto updateProgress(Long id, int progress) {
        TaskEntity task = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        task.setProgressPercentage(Math.max(0, Math.min(100, progress)));
        if (progress > 0 && task.getStatus() == TaskStatus.TODO) {
            task.setStatus(TaskStatus.IN_PROGRESS);
        }
        return toDto(taskRepo.save(task));
    }

    @Transactional
    public TaskDto submitForReview(Long id) {
        TaskEntity task = taskRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        task.setStatus(TaskStatus.IN_REVIEW);
        TaskEntity saved = taskRepo.save(task);
        if (task.getProject().getProjectManager() != null) {
            notificationService.notifyUser(task.getProject().getProjectManager(), "APPROVAL",
                    "Task Submitted for Review", task.getTaskKey() + " is ready for review", "TASK", task.getId());
        }
        return toDto(saved);
    }

    @Transactional
    public TaskDto addSubtask(Long taskId, String title, Long assignedToId) {
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        SubtaskEntity sub = new SubtaskEntity();
        sub.setTask(task);
        sub.setTitle(title.trim());
        sub.setSortOrder(task.getSubtasks().size());
        if (assignedToId != null) sub.setAssignedTo(userRepo.findById(assignedToId).orElse(null));
        subtaskRepo.save(sub);
        task.getSubtasks().add(sub);
        return toDto(task);
    }

    @Transactional
    public void toggleSubtask(Long subtaskId, boolean completed) {
        SubtaskEntity sub = subtaskRepo.findById(subtaskId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Subtask not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), sub.getTask());
        sub.setCompleted(completed);
        subtaskRepo.save(sub);
    }

    @Transactional
    public TaskDto addDependency(Long taskId, Long dependsOnTaskId) {
        if (taskId.equals(dependsOnTaskId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A task cannot depend on itself");
        }
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        if (depRepo.existsByTaskIdAndDependsOnTaskId(taskId, dependsOnTaskId)) {
            return toDto(task);
        }
        // BFS cycle check: if dependsOnTaskId transitively depends on taskId, adding this edge creates a cycle
        Set<Long> visited = new HashSet<>();
        Deque<Long> queue = new ArrayDeque<>();
        queue.add(dependsOnTaskId);
        while (!queue.isEmpty()) {
            Long curr = queue.poll();
            if (curr.equals(taskId)) {
                throw new ApiException(HttpStatus.CONFLICT, "Circular task dependency detected");
            }
            if (visited.add(curr)) {
                depRepo.findByTaskId(curr).forEach(d -> queue.add(d.getDependsOnTaskId()));
            }
        }
        TaskDependencyEntity dep = new TaskDependencyEntity();
        dep.setTaskId(taskId);
        dep.setDependsOnTaskId(dependsOnTaskId);
        depRepo.save(dep);
        return toDto(task);
    }

    @Transactional
    public TaskAttachmentEntity uploadAttachment(Long taskId, MultipartFile file) {
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireTaskAccess(current, task);
        UserEntity user = userRepo.findById(current.getId()).orElseThrow();
        var stored = fileStorage.store(file, "tasks", false);
        TaskAttachmentEntity att = new TaskAttachmentEntity();
        att.setTask(task);
        att.setUploadedBy(user);
        att.setOriginalFilename(stored.originalFilename());
        att.setStoredFilename(stored.storedFilename());
        att.setContentType(stored.contentType());
        att.setFileSizeBytes(stored.sizeBytes());
        att.setStoragePath(stored.storagePath());
        return attachRepo.save(att);
    }
}
