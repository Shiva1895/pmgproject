package com.smarttask.projects;

import com.smarttask.collaboration.ActivityLogService;
import com.smarttask.common.ApiException;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.ProjectStatus;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.common.PageResponse;
import com.smarttask.notifications.NotificationService;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.teams.TeamRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
public class ProjectService {
    private final ProjectRepository projectRepo;
    private final ProjectMemberRepository memberRepo;
    private final TaskRepository taskRepo;
    private final UserRepository userRepo;
    private final TeamRepository teamRepo;
    private final AccessControlService accessControl;
    private final NotificationService notificationService;
    private final ActivityLogService activityLog;

    public ProjectService(
            ProjectRepository projectRepo,
            ProjectMemberRepository memberRepo,
            TaskRepository taskRepo,
            UserRepository userRepo,
            TeamRepository teamRepo,
            AccessControlService accessControl,
            NotificationService notificationService,
            ActivityLogService activityLog
    ) {
        this.projectRepo = projectRepo;
        this.memberRepo = memberRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
        this.teamRepo = teamRepo;
        this.accessControl = accessControl;
        this.notificationService = notificationService;
        this.activityLog = activityLog;
    }

    public record ProjectSummaryDto(
            Long id,
            String projectKey,
            String name,
            String description,
            String objectives,
            String projectCategory,
            String technologyStack,
            BigDecimal estimatedBudget,
            Long clientId,
            String clientName,
            Long projectManagerId,
            String projectManagerName,
            Long technicalArchitectId,
            String technicalArchitectName,
            ProjectStatus status,
            Priority priority,
            LocalDate startDate,
            LocalDate deadline,
            int progressPercentage,
            boolean archived,
            long totalTasks,
            long completedTasks,
            long overdueTasks,
            String healthStatus,
            Instant createdAt
    ) {}

    public ProjectSummaryDto toDto(ProjectEntity p) {
        List<TaskEntity> tasks = taskRepo.findByProjectId(p.getId());
        long total = tasks.size();
        long completed = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long overdue = tasks.stream().filter(TaskEntity::isOverdue).count();
        String health = overdue >= 3 || (p.getDeadline() != null && p.getDeadline().isBefore(LocalDate.now()) && p.getStatus() != ProjectStatus.COMPLETED)
                ? "CRITICAL"
                : overdue > 0 ? "AT_RISK" : "HEALTHY";
        return new ProjectSummaryDto(
                p.getId(),
                p.getProjectKey(),
                p.getName(),
                p.getDescription(),
                p.getObjectives(),
                p.getProjectCategory(),
                p.getTechnologyStack(),
                p.getEstimatedBudget(),
                p.getClient() != null ? p.getClient().getId() : null,
                p.getClient() != null ? p.getClient().getFullName() : null,
                p.getProjectManager() != null ? p.getProjectManager().getId() : null,
                p.getProjectManager() != null ? p.getProjectManager().getFullName() : null,
                p.getTechnicalArchitect() != null ? p.getTechnicalArchitect().getId() : null,
                p.getTechnicalArchitect() != null ? p.getTechnicalArchitect().getFullName() : null,
                p.getStatus(),
                p.getPriority(),
                p.getStartDate(),
                p.getDeadline(),
                p.getProgressPercentage(),
                p.isArchived(),
                total,
                completed,
                overdue,
                health,
                p.getCreatedAt()
        );
    }

    public PageResponse<ProjectSummaryDto> list(ProjectStatus status, boolean archived, String search, int page, int size) {
        UserPrincipal current = accessControl.currentUser();
        Long scopeUser = accessControl.isCeo(current) ? null : current.getId();
        String q = (search == null || search.isBlank()) ? null : search.trim();
        var result = projectRepo.findScopedProjects(scopeUser, status, archived, q, PageRequest.of(page, Math.min(size, 100)));
        return PageResponse.from(result, this::toDto);
    }

    public ProjectSummaryDto get(Long id) {
        ProjectEntity p = projectRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), p);
        return toDto(p);
    }

    public Map<String, Object> getDashboard(Long id) {
        ProjectSummaryDto summary = get(id);
        var members = memberRepo.findByProjectId(id).stream()
                .map(m -> Map.<String, Object>of(
                        "userId", m.getUser().getId(),
                        "fullName", m.getUser().getFullName(),
                        "projectRole", m.getProjectRole()
                )).toList();
        return Map.of("project", summary, "members", members);
    }

    @Transactional
    public ProjectSummaryDto create(
            String projectKey, String name, String description, String objectives,
            String category, String techStack, BigDecimal budget,
            Priority priority, ProjectStatus status, LocalDate startDate, LocalDate deadline,
            Long pmId, Long taId, Long clientId, Long clientRequestId
    ) {
        String key = projectKey.trim().toUpperCase();
        if (projectRepo.existsByProjectKeyIgnoreCase(key)) {
            throw new ApiException(HttpStatus.CONFLICT, "Project key already exists: " + key);
        }
        UserEntity actor = userRepo.findById(accessControl.currentUser().getId()).orElse(null);

        ProjectEntity p = new ProjectEntity();
        p.setProjectKey(key);
        p.setName(name.trim());
        p.setDescription(description);
        p.setObjectives(objectives);
        p.setProjectCategory(category);
        p.setTechnologyStack(techStack);
        p.setEstimatedBudget(budget);
        p.setPriority(priority != null ? priority : Priority.MEDIUM);
        p.setStatus(status != null ? status : ProjectStatus.PLANNING);
        p.setStartDate(startDate);
        p.setDeadline(deadline);
        p.setCreatedBy(actor);
        p.setClientRequestId(clientRequestId);

        if (pmId != null) p.setProjectManager(userRepo.findById(pmId).orElse(null));
        if (taId != null) p.setTechnicalArchitect(userRepo.findById(taId).orElse(null));
        if (clientId != null) p.setClient(userRepo.findById(clientId).orElse(null));

        ProjectEntity saved = projectRepo.save(p);
        ensureMember(saved, saved.getProjectManager(), "PM");
        ensureMember(saved, saved.getTechnicalArchitect(), "TA");
        ensureMember(saved, saved.getClient(), "CLIENT_OBSERVER");

        if (saved.getProjectManager() != null) {
            notificationService.notifyUser(saved.getProjectManager(), "PROJECT_UPDATE",
                    "Assigned as Project Manager", "You were assigned as PM for " + saved.getName(), "PROJECT", saved.getId());
        }
        if (saved.getTechnicalArchitect() != null) {
            notificationService.notifyUser(saved.getTechnicalArchitect(), "PROJECT_UPDATE",
                    "Assigned as Technical Architect", "You were assigned as TA for " + saved.getName(), "PROJECT", saved.getId());
        }
        activityLog.log(actor, "PROJECT", saved.getId(), "PROJECT_CREATED", "Created project " + saved.getProjectKey());
        return toDto(saved);
    }

    @Transactional
    public ProjectSummaryDto update(
            Long id, String name, String description, String objectives,
            String category, String techStack, BigDecimal budget,
            Priority priority, ProjectStatus status, LocalDate startDate, LocalDate deadline,
            Long pmId, Long taId, Long clientId
    ) {
        ProjectEntity p = projectRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireProjectManagement(current, p);

        if (name != null && !name.isBlank()) p.setName(name.trim());
        if (description != null) p.setDescription(description);
        if (objectives != null) p.setObjectives(objectives);
        if (category != null) p.setProjectCategory(category);
        if (techStack != null) p.setTechnologyStack(techStack);
        if (budget != null) p.setEstimatedBudget(budget);
        if (priority != null) p.setPriority(priority);
        if (status != null) p.setStatus(status);
        if (startDate != null) p.setStartDate(startDate);
        if (deadline != null) p.setDeadline(deadline);

        if (accessControl.isCeo(current)) {
            if (pmId != null) p.setProjectManager(userRepo.findById(pmId).orElse(null));
            if (taId != null) p.setTechnicalArchitect(userRepo.findById(taId).orElse(null));
            if (clientId != null) p.setClient(userRepo.findById(clientId).orElse(null));
        }

        ProjectEntity saved = projectRepo.save(p);
        ensureMember(saved, saved.getProjectManager(), "PM");
        ensureMember(saved, saved.getTechnicalArchitect(), "TA");
        return toDto(saved);
    }

    @Transactional
    public void addMember(Long projectId, Long userId, Long teamId, String role) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectManagement(accessControl.currentUser(), p);
        UserEntity user = userRepo.findById(userId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        if (memberRepo.existsByProjectIdAndUserId(projectId, userId)) return;
        ProjectMemberEntity pm = new ProjectMemberEntity();
        pm.setProject(p);
        pm.setUser(user);
        if (teamId != null) pm.setTeam(teamRepo.findById(teamId).orElse(null));
        pm.setProjectRole(role != null ? role : "MEMBER");
        memberRepo.save(pm);
    }

    @Transactional
    public void recalculateProgress(Long projectId) {
        ProjectEntity p = projectRepo.findById(projectId).orElse(null);
        if (p == null) return;
        long total = taskRepo.countByProjectId(projectId);
        if (total == 0) return;
        long done = taskRepo.countByProjectIdAndStatus(projectId, TaskStatus.COMPLETED);
        p.setProgressPercentage((int) Math.round((done * 100.0) / total));
        projectRepo.save(p);
    }

    private void ensureMember(ProjectEntity project, UserEntity user, String role) {
        if (user == null) return;
        if (!memberRepo.existsByProjectIdAndUserId(project.getId(), user.getId())) {
            ProjectMemberEntity m = new ProjectMemberEntity();
            m.setProject(project);
            m.setUser(user);
            m.setProjectRole(role);
            memberRepo.save(m);
        }
    }
}
