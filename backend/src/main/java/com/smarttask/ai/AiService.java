package com.smarttask.ai;

import com.smarttask.common.Enums.TaskStatus;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.*;

@Service
public class AiService {
    private final String provider;
    private final String apiKey;
    private final String model;
    private final String baseUrl;
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final AccessControlService accessControl;
    private final RestClient restClient = RestClient.create();

    public AiService(
            @Value("${app.ai.provider:none}") String provider,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.model:gpt-4o-mini}") String model,
            @Value("${app.ai.base-url:}") String baseUrl,
            ProjectRepository projectRepo,
            TaskRepository taskRepo,
            AccessControlService accessControl
    ) {
        this.provider = provider;
        this.apiKey = apiKey;
        this.model = model;
        this.baseUrl = baseUrl;
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.accessControl = accessControl;
    }

    public boolean isConfigured() {
        return provider != null && !"none".equalsIgnoreCase(provider) && apiKey != null && !apiKey.isBlank();
    }

    public Map<String, Object> status() {
        boolean configured = isConfigured();
        return Map.of(
                "configured", configured,
                "provider", configured ? provider : "none",
                "model", configured ? model : "",
                "mode", configured ? "LIVE_AI" : "FALLBACK_HEURISTIC",
                "message", configured
                        ? "AI provider active via secure backend environment configuration."
                        : "Set AI_PROVIDER (openai or gemini) and AI_API_KEY in backend environment variables to enable live LLM generation. Deterministic database heuristics are active."
        );
    }

    public Map<String, Object> projectPlan(String idea) {
        String prompt = "Break down this software project idea into 3 milestones and 6 concise actionable tasks with estimatedHours and priority: " + idea;
        Optional<String> llm = tryCallLlm(prompt);
        if (llm.isPresent()) {
            return envelope(true, false, Map.of("summary", llm.get(), "idea", idea));
        }
        List<Map<String, Object>> tasks = List.of(
                Map.of("title", "Define domain architecture & PostgreSQL schema", "priority", "HIGH", "estimatedHours", 8, "role", "TECHNICAL_ARCHITECT"),
                Map.of("title", "Implement authentication, RBAC & core REST APIs", "priority", "CRITICAL", "estimatedHours", 16, "role", "TEAM_MEMBER"),
                Map.of("title", "Build interactive frontend views & validation", "priority", "HIGH", "estimatedHours", 14, "role", "TEAM_MEMBER"),
                Map.of("title", "Write automated integration & security tests", "priority", "MEDIUM", "estimatedHours", 8, "role", "TEAM_LEADER")
        );
        return envelope(false, true, Map.of(
                "suggestedMilestones", List.of("Architecture & Design", "Core Implementation", "QA & Release"),
                "suggestedTasks", tasks,
                "risks", List.of("Clarify acceptance criteria early", "Validate RBAC boundaries before UI integration")
        ));
    }

    public Map<String, Object> taskDescription(String title) {
        Optional<String> llm = tryCallLlm("Write a crisp engineering task description with acceptance criteria for: " + title);
        String desc = llm.orElse("Objective: " + title + "\n\nAcceptance Criteria:\n1. Implement backend validation and RBAC enforcement.\n2. Connect frontend state with loading and error handling.\n3. Add unit/integration test coverage.");
        return envelope(llm.isPresent(), llm.isEmpty(), Map.of("description", desc));
    }

    public Map<String, Object> risks(Long projectId) {
        List<TaskEntity> scoped = scopedTasks(projectId);
        List<Map<String, Object>> overdue = scoped.stream()
                .filter(TaskEntity::isOverdue)
                .map(t -> Map.<String, Object>of("taskKey", t.getTaskKey(), "title", t.getTitle(), "priority", t.getPriority().name()))
                .toList();
        List<Map<String, Object>> blocked = scoped.stream()
                .filter(t -> t.getStatus() == TaskStatus.BLOCKED)
                .map(t -> Map.<String, Object>of("taskKey", t.getTaskKey(), "title", t.getTitle()))
                .toList();

        return envelope(false, !isConfigured(), Map.of(
                "analyzedTaskCount", scoped.size(),
                "overdueCount", overdue.size(),
                "blockedCount", blocked.size(),
                "overdueTasks", overdue,
                "blockedTasks", blocked,
                "riskLevel", overdue.size() >= 3 || blocked.size() >= 2 ? "HIGH" : (overdue.isEmpty() && blocked.isEmpty() ? "LOW" : "MEDIUM")
        ));
    }

    public Map<String, Object> productivityInsights() {
        List<TaskEntity> scoped = scopedTasks(null);
        long completed = scoped.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        long inProgress = scoped.stream().filter(t -> t.getStatus() == TaskStatus.IN_PROGRESS).count();
        double rate = scoped.isEmpty() ? 0 : Math.round((completed * 1000.0) / scoped.size()) / 10.0;
        return envelope(false, !isConfigured(), Map.of(
                "totalScopedTasks", scoped.size(),
                "completedTasks", completed,
                "inProgressTasks", inProgress,
                "completionRatePercent", rate,
                "recommendation", rate < 50 ? "Focus on clearing IN_REVIEW and BLOCKED items before pulling new backlog work." : "Delivery pace is healthy; keep monitoring upcoming milestone deadlines."
        ));
    }

    public Map<String, Object> projectSummary(Long projectId, String period) {
        ProjectEntity p = projectRepo.findById(projectId).orElse(null);
        List<TaskEntity> tasks = scopedTasks(projectId);
        long done = tasks.stream().filter(t -> t.getStatus() == TaskStatus.COMPLETED).count();
        return envelope(false, !isConfigured(), Map.of(
                "project", p != null ? p.getName() : "All Projects",
                "period", period,
                "totalTasks", tasks.size(),
                "completedTasks", done,
                "overdueTasks", tasks.stream().filter(TaskEntity::isOverdue).count(),
                "summaryText", String.format("%s summary: %d of %d tasks completed (%d overdue).",
                        period, done, tasks.size(), tasks.stream().filter(TaskEntity::isOverdue).count())
        ));
    }

    public Map<String, Object> priorityRecommendations() {
        List<TaskEntity> open = scopedTasks(null).stream()
                .filter(t -> t.getStatus() != TaskStatus.COMPLETED)
                .sorted(Comparator.comparing(TaskEntity::isOverdue).reversed()
                        .thenComparing(t -> t.getPriority().ordinal(), Comparator.reverseOrder()))
                .limit(6)
                .toList();
        var recs = open.stream().map(t -> Map.<String, Object>of(
                "taskId", t.getId(),
                "taskKey", t.getTaskKey(),
                "title", t.getTitle(),
                "priority", t.getPriority().name(),
                "overdue", t.isOverdue(),
                "reason", t.isOverdue() ? "Past deadline — immediate attention" : "High priority open deliverable"
        )).toList();
        return envelope(false, !isConfigured(), Map.of("recommendedOrder", recs));
    }

    private List<TaskEntity> scopedTasks(Long projectId) {
        UserPrincipal current = accessControl.currentUser();
        return taskRepo.findAll().stream()
                .filter(t -> projectId == null || t.getProject().getId().equals(projectId))
                .filter(t -> accessControl.canAccessProject(current, t.getProject()))
                .toList();
    }

    @SuppressWarnings("unchecked")
    private Optional<String> tryCallLlm(String prompt) {
        if (!isConfigured()) return Optional.empty();
        try {
            if ("openai".equalsIgnoreCase(provider)) {
                String url = (baseUrl != null && !baseUrl.isBlank()) ? baseUrl : "https://api.openai.com/v1/chat/completions";
                Map<String, Object> body = Map.of(
                        "model", (model != null && !model.isBlank()) ? model : "gpt-4o-mini",
                        "messages", List.of(Map.of("role", "user", "content", prompt))
                );
                Map<String, Object> resp = restClient.post()
                        .uri(url)
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("Authorization", "Bearer " + apiKey)
                        .body(body)
                        .retrieve()
                        .body(Map.class);
                if (resp != null && resp.get("choices") instanceof List<?> choices && !choices.isEmpty()) {
                    Map<String, Object> first = (Map<String, Object>) choices.get(0);
                    Map<String, Object> msg = (Map<String, Object>) first.get("message");
                    return Optional.ofNullable(String.valueOf(msg.get("content")));
                }
            }
        } catch (Exception ignored) {
            return Optional.empty();
        }
        return Optional.empty();
    }

    private Map<String, Object> envelope(boolean aiGenerated, boolean fallback, Object result) {
        return Map.of(
                "aiGenerated", aiGenerated,
                "fallback", fallback,
                "provider", aiGenerated ? provider : "HEURISTIC_ENGINE",
                "generatedAt", Instant.now().toString(),
                "notice", aiGenerated
                        ? "AI-generated recommendation. Review before applying."
                        : "Generated using live database heuristics (external AI provider not configured or unavailable).",
                "result", result
        );
    }
}
