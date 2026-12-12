package com.smarttask.clients;

import com.smarttask.collaboration.ActivityLogService;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.ClientRequestStatus;
import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.ProjectStatus;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.notifications.NotificationService;
import com.smarttask.projects.ProjectService;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/clients")
public class ClientRequestController {
    private final ClientRequestRepository reqRepo;
    private final UserRepository userRepo;
    private final ProjectService projectService;
    private final AccessControlService accessControl;
    private final ActivityLogService activityLog;
    private final NotificationService notificationService;

    public ClientRequestController(
            ClientRequestRepository reqRepo,
            UserRepository userRepo,
            ProjectService projectService,
            AccessControlService accessControl,
            ActivityLogService activityLog,
            NotificationService notificationService
    ) {
        this.reqRepo = reqRepo;
        this.userRepo = userRepo;
        this.projectService = projectService;
        this.accessControl = accessControl;
        this.activityLog = activityLog;
        this.notificationService = notificationService;
    }

    public record ClientRequestDto(
            Long id, String requestCode, Long clientId, String clientName,
            String title, String description, String businessGoals,
            BigDecimal expectedBudget, LocalDate desiredDeadline,
            Priority priority, ClientRequestStatus status,
            String reviewNotes, Long convertedProjectId, Instant createdAt
    ) {}

    public record SubmitBody(
            @NotBlank String title,
            @NotBlank String description,
            String businessGoals,
            BigDecimal expectedBudget,
            LocalDate desiredDeadline,
            Priority priority
    ) {}

    public record ReviewBody(@NotNull ClientRequestStatus status, String reviewNotes) {}
    public record ConvertBody(@NotBlank String projectKey, @NotNull Long projectManagerId, @NotNull Long technicalArchitectId, LocalDate startDate, LocalDate deadline) {}
    public record FeedbackBody(Integer rating, @NotBlank String comments) {}

    @GetMapping("/requests")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','CLIENT')")
    public ApiResponse<List<ClientRequestDto>> list() {
        UserPrincipal current = accessControl.currentUser();
        List<ClientRequestEntity> rows = current.hasRole(RoleName.CLIENT)
                ? reqRepo.findByClientIdOrderByCreatedAtDesc(current.getId())
                : reqRepo.findAllByOrderByCreatedAtDesc();
        return ApiResponse.ok(rows.stream().map(this::toDto).toList());
    }

    @PostMapping("/requests")
    @PreAuthorize("hasAnyRole('CLIENT','CEO')")
    @Transactional
    public ApiResponse<ClientRequestDto> submit(@Valid @RequestBody SubmitBody body) {
        UserEntity client = userRepo.findById(accessControl.currentUser().getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        ClientRequestEntity entity = new ClientRequestEntity();
        entity.setRequestCode("REQ-" + (System.currentTimeMillis() % 100000));
        entity.setClient(client);
        entity.setTitle(body.title().trim());
        entity.setDescription(body.description());
        entity.setBusinessGoals(body.businessGoals());
        entity.setExpectedBudget(body.expectedBudget());
        entity.setDesiredDeadline(body.desiredDeadline());
        entity.setPriority(body.priority() != null ? body.priority() : Priority.MEDIUM);
        ClientRequestEntity saved = reqRepo.save(entity);
        activityLog.log(client, "CLIENT_REQUEST", saved.getId(), "REQUEST_SUBMITTED", saved.getTitle());
        return ApiResponse.ok("Project request submitted", toDto(saved));
    }

    @PatchMapping("/requests/{id}/review")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<ClientRequestDto> review(@PathVariable Long id, @Valid @RequestBody ReviewBody body) {
        ClientRequestEntity entity = reqRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Request not found"));
        UserEntity ceo = userRepo.findById(accessControl.currentUser().getId()).orElse(null);
        entity.setStatus(body.status());
        entity.setReviewNotes(body.reviewNotes());
        entity.setReviewedByCeo(ceo);
        ClientRequestEntity saved = reqRepo.save(entity);
        notificationService.notifyUser(entity.getClient(), "PROJECT_UPDATE",
                "Project Request Updated", "Your request " + entity.getRequestCode() + " is now " + body.status(),
                "CLIENT_REQUEST", entity.getId());
        return ApiResponse.ok("Request reviewed", toDto(saved));
    }

    @PostMapping("/requests/{id}/convert")
    @PreAuthorize("hasRole('CEO')")
    @Transactional
    public ApiResponse<ProjectService.ProjectSummaryDto> convert(@PathVariable Long id, @Valid @RequestBody ConvertBody body) {
        ClientRequestEntity entity = reqRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Request not found"));
        if (entity.getStatus() == ClientRequestStatus.CONVERTED_TO_PROJECT) {
            throw new ApiException(HttpStatus.CONFLICT, "Request already converted to a project");
        }
        var project = projectService.create(
                body.projectKey(),
                entity.getTitle(),
                entity.getDescription(),
                entity.getBusinessGoals(),
                "Client Project",
                null,
                entity.getExpectedBudget(),
                entity.getPriority(),
                ProjectStatus.PLANNING,
                body.startDate() != null ? body.startDate() : LocalDate.now(),
                body.deadline() != null ? body.deadline() : entity.getDesiredDeadline(),
                body.projectManagerId(),
                body.technicalArchitectId(),
                entity.getClient().getId(),
                entity.getId()
        );
        entity.setStatus(ClientRequestStatus.CONVERTED_TO_PROJECT);
        entity.setConvertedProjectId(project.id());
        reqRepo.save(entity);
        return ApiResponse.ok("Converted to project", project);
    }

    @PostMapping("/projects/{projectId}/feedback")
    @PreAuthorize("hasAnyRole('CLIENT','CEO')")
    public ApiResponse<Void> feedback(@PathVariable Long projectId, @Valid @RequestBody FeedbackBody body) {
        UserEntity actor = userRepo.findById(accessControl.currentUser().getId()).orElse(null);
        activityLog.log(actor, "PROJECT", projectId, "CLIENT_FEEDBACK", body.comments());
        return ApiResponse.ok("Feedback submitted", null);
    }

    private ClientRequestDto toDto(ClientRequestEntity e) {
        return new ClientRequestDto(
                e.getId(), e.getRequestCode(), e.getClient().getId(), e.getClient().getFullName(),
                e.getTitle(), e.getDescription(), e.getBusinessGoals(), e.getExpectedBudget(),
                e.getDesiredDeadline(), e.getPriority(), e.getStatus(), e.getReviewNotes(),
                e.getConvertedProjectId(), e.getCreatedAt()
        );
    }
}
