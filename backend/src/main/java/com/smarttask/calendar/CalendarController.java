package com.smarttask.calendar;

import com.smarttask.collaboration.CollaborationRepositories.MeetingRepository;
import com.smarttask.common.ApiResponse;
import com.smarttask.milestones.MilestoneRepository;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/calendar")
public class CalendarController {
    private final TaskRepository taskRepo;
    private final MilestoneRepository milestoneRepo;
    private final MeetingRepository meetingRepo;
    private final ProjectRepository projectRepo;
    private final UserRepository userRepo;
    private final AccessControlService accessControl;

    public CalendarController(
            TaskRepository taskRepo,
            MilestoneRepository milestoneRepo,
            MeetingRepository meetingRepo,
            ProjectRepository projectRepo,
            UserRepository userRepo,
            AccessControlService accessControl
    ) {
        this.taskRepo = taskRepo;
        this.milestoneRepo = milestoneRepo;
        this.meetingRepo = meetingRepo;
        this.projectRepo = projectRepo;
        this.userRepo = userRepo;
        this.accessControl = accessControl;
    }

    public record CalendarEventDto(
            String id, Long sourceId, String type, String title, Instant start, Instant end,
            Long projectId, String projectName, String status, String priority
    ) {}

    public record CreateMeetingRequest(@NotBlank String title, String description, Long projectId, String meetingLink, @NotNull Instant startTime, @NotNull Instant endTime) {}

    @GetMapping("/events")
    public ApiResponse<List<CalendarEventDto>> events(@RequestParam(required = false) Long projectId) {
        UserPrincipal current = accessControl.currentUser();
        List<CalendarEventDto> events = new ArrayList<>();

        List<ProjectEntity> projects = projectRepo.findByArchivedFalse().stream()
                .filter(p -> projectId == null || p.getId().equals(projectId))
                .filter(p -> accessControl.canAccessProject(current, p))
                .toList();

        for (ProjectEntity p : projects) {
            for (TaskEntity t : taskRepo.findByProjectId(p.getId())) {
                if (t.getDueDate() != null) {
                    events.add(new CalendarEventDto(
                            "task-" + t.getId(), t.getId(), "TASK_DEADLINE",
                            t.getTaskKey() + ": " + t.getTitle(),
                            t.getDueDate(), t.getDueDate(),
                            p.getId(), p.getName(), t.getStatus().name(), t.getPriority().name()
                    ));
                }
            }
            milestoneRepo.findByProjectIdOrderByDueDateAsc(p.getId()).forEach(m -> {
                if (m.getDueDate() != null) {
                    events.add(new CalendarEventDto(
                            "ms-" + m.getId(), m.getId(), "MILESTONE",
                            "Milestone: " + m.getTitle(),
                            m.getDueDate().atStartOfDay().toInstant(java.time.ZoneOffset.UTC), null,
                            p.getId(), p.getName(), m.getStatus().name(), "HIGH"
                    ));
                }
            });
        }

        meetingRepo.findAllByOrderByStartTimeAsc().stream()
                .filter(m -> projectId == null || (m.getProject() != null && m.getProject().getId().equals(projectId)))
                .filter(m -> m.getProject() == null || accessControl.canAccessProject(current, m.getProject()))
                .forEach(m -> events.add(new CalendarEventDto(
                        "meet-" + m.getId(), m.getId(), "MEETING",
                        m.getTitle(), m.getStartTime(), m.getEndTime(),
                        m.getProject() != null ? m.getProject().getId() : null,
                        m.getProject() != null ? m.getProject().getName() : "Organization",
                        "SCHEDULED", "MEDIUM"
                )));

        return ApiResponse.ok(events);
    }

    @PostMapping("/meetings")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    public ApiResponse<Map<String, Object>> createMeeting(@Valid @RequestBody CreateMeetingRequest req) {
        UserEntity org = userRepo.findById(accessControl.currentUser().getId()).orElseThrow();
        MeetingEntity m = new MeetingEntity();
        m.setOrganizer(org);
        m.setTitle(req.title().trim());
        m.setDescription(req.description());
        m.setMeetingLink(req.meetingLink());
        m.setStartTime(req.startTime());
        m.setEndTime(req.endTime());
        if (req.projectId() != null) {
            m.setProject(projectRepo.findById(req.projectId()).orElse(null));
        }
        MeetingEntity saved = meetingRepo.save(m);
        return ApiResponse.ok("Meeting scheduled", Map.of("id", saved.getId(), "title", saved.getTitle()));
    }
}
