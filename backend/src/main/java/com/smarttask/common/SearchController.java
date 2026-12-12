package com.smarttask.common;

import com.smarttask.milestones.MilestoneRepository;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/search")
public class SearchController {
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final UserRepository userRepo;
    private final MilestoneRepository milestoneRepo;
    private final AccessControlService accessControl;

    public SearchController(
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            UserRepository userRepo,
            MilestoneRepository milestoneRepo,
            AccessControlService accessControl
    ) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
        this.milestoneRepo = milestoneRepo;
        this.accessControl = accessControl;
    }

    @GetMapping
    public ApiResponse<Map<String, List<Map<String, Object>>>> search(@RequestParam String q) {
        String term = q == null ? "" : q.trim().toLowerCase();
        UserPrincipal current = accessControl.currentUser();

        var projects = projectRepo.findByArchivedFalse().stream()
                .filter(p -> accessControl.canAccessProject(current, p))
                .filter(p -> p.getName().toLowerCase().contains(term) || p.getProjectKey().toLowerCase().contains(term))
                .limit(6)
                .map(p -> Map.<String, Object>of("id", p.getId(), "projectKey", p.getProjectKey(), "name", p.getName()))
                .toList();

        var tasks = taskRepo.findAll().stream()
                .filter(t -> accessControl.canAccessProject(current, t.getProject()))
                .filter(t -> t.getTitle().toLowerCase().contains(term) || t.getTaskKey().toLowerCase().contains(term))
                .limit(8)
                .map(t -> Map.<String, Object>of("id", t.getId(), "taskKey", t.getTaskKey(), "title", t.getTitle()))
                .toList();

        var employees = userRepo.findAll().stream()
                .filter(u -> u.getFullName().toLowerCase().contains(term) || u.getEmail().toLowerCase().contains(term))
                .limit(6)
                .map(u -> Map.<String, Object>of("id", u.getId(), "fullName", u.getFullName(), "email", u.getEmail(),
                        "designation", u.getDesignation() != null ? u.getDesignation() : ""))
                .toList();

        List<Map<String, Object>> milestones = new ArrayList<>();
        milestoneRepo.findAll().stream()
                .filter(m -> accessControl.canAccessProject(current, m.getProject()))
                .filter(m -> m.getTitle().toLowerCase().contains(term))
                .limit(5)
                .forEach(m -> milestones.add(Map.of("id", m.getId(), "title", m.getTitle(), "projectId", m.getProject().getId())));

        return ApiResponse.ok(Map.of(
                "projects", projects,
                "tasks", tasks,
                "employees", employees,
                "milestones", milestones
        ));
    }
}
