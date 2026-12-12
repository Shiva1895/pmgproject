package com.smarttask.analytics;

import com.smarttask.collaboration.CollaborationRepositories.TimeEntryRepository;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.ProjectStatus;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.departments.DepartmentRepository;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final UserRepository userRepo;
    private final DepartmentRepository deptRepo;
    private final TimeEntryRepository timeRepo;
    private final AccessControlService accessControl;

    public AnalyticsController(
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            UserRepository userRepo,
            DepartmentRepository deptRepo,
            TimeEntryRepository timeRepo,
            AccessControlService accessControl
    ) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
        this.deptRepo = deptRepo;
        this.timeRepo = timeRepo;
        this.accessControl = accessControl;
    }

    @GetMapping("/dashboard")
    public ApiResponse<Map<String, Object>> dashboard() {
        UserPrincipal current = accessControl.currentUser();
        boolean ceo = accessControl.isCeo(current);

        List<ProjectEntity> projects = projectRepo.findByArchivedFalse().stream()
                .filter(p -> ceo || accessControl.canAccessProject(current, p))
                .toList();

        List<TaskEntity> tasks = ceo
                ? taskRepo.findAll()
                : taskRepo.findAll().stream().filter(t -> accessControl.canAccessProject(current, t.getProject())).toList();

        long activeProjects = projects.stream().filter(p -> p.getStatus() == ProjectStatus.IN_PROGRESS || p.getStatus() == ProjectStatus.PLANNING).count();
        long completedProjects = projects.stream().filter(p -> p.getStatus() == ProjectStatus.COMPLETED).count();
        long delayedProjects = projects.stream().filter(p -> p.getDeadline() != null && p.getDeadline().isBefore(LocalDate.now()) && p.getStatus() != ProjectStatus.COMPLETED).count();
        long overdueTasks = tasks.stream().filter(TaskEntity::isOverdue).count();
        long completedTasks = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long inReviewTasks = tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_REVIEW).count();
        long blockedTasks = tasks.stream().filter(t -> t.getStatus() == TaskStatus.BLOCKED).count();
        long technicalTasks = tasks.stream().filter(TaskEntity::isTechnicalTask).count();

        double loggedHours = timeRepo.findByUserIdOrderByWorkDateDesc(current.getId()).stream()
                .mapToDouble(e -> e.getHoursLogged().doubleValue())
                .sum();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalProjects", projects.size());
        stats.put("assignedProjects", projects.size());
        stats.put("activeProjects", activeProjects);
        stats.put("completedProjects", completedProjects);
        stats.put("delayedProjects", delayedProjects);
        stats.put("totalEmployees", userRepo.count());
        stats.put("totalDepartments", deptRepo.count());
        stats.put("totalTasks", tasks.size());
        stats.put("assignedTasks", taskRepo.findByAssigneeUserId(current.getId()).size());
        stats.put("completedTasks", completedTasks);
        stats.put("overdueTasks", overdueTasks);
        stats.put("inReviewTasks", inReviewTasks);
        stats.put("blockedTasks", blockedTasks);
        stats.put("technicalTasks", technicalTasks);
        stats.put("pendingApprovals", inReviewTasks);
        stats.put("loggedHours", Math.round(loggedHours * 10.0) / 10.0);

        var projectsByStatus = Arrays.stream(ProjectStatus.values())
                .map(s -> Map.<String, Object>of("name", s.name(), "value", projects.stream().filter(p -> p.getStatus() == s).count()))
                .filter(m -> (Long) m.get("value") > 0)
                .toList();

        var tasksByStatus = Arrays.stream(TaskStatus.values())
                .map(s -> Map.<String, Object>of("name", s.name(), "value", tasks.stream().filter(t -> t.getStatus() == s).count()))
                .toList();

        var tasksByPriority = Arrays.stream(Priority.values())
                .map(p -> Map.<String, Object>of("name", p.name(), "value", tasks.stream().filter(t -> t.getPriority() == p).count()))
                .toList();

        var deptWorkload = deptRepo.findAll().stream()
                .map(d -> Map.<String, Object>of(
                        "name", d.getName().split(" ")[0],
                        "value", tasks.stream().filter(t -> t.getTeam() != null && t.getTeam().getDepartment().getId().equals(d.getId())).count()
                ))
                .toList();

        var monthlyTrends = List.of(
                Map.of("name", "Created", "value", tasks.size()),
                Map.of("name", "In Progress", "value", tasks.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count()),
                Map.of("name", "In Review", "value", inReviewTasks),
                Map.of("name", "Completed", "value", completedTasks)
        );

        String primaryRole = Arrays.stream(RoleName.values())
                .map(Enum::name)
                .filter(current.getRoleNames()::contains)
                .findFirst()
                .orElse("TEAM_MEMBER");

        return ApiResponse.ok(Map.of(
                "role", primaryRole,
                "stats", stats,
                "charts", Map.of(
                        "projectsByStatus", projectsByStatus,
                        "tasksByStatus", tasksByStatus,
                        "tasksByPriority", tasksByPriority,
                        "departmentWorkload", deptWorkload,
                        "monthlyTrends", monthlyTrends
                ),
                "highlights", List.of()
        ));
    }
}
