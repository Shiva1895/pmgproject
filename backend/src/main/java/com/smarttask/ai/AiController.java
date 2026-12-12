package com.smarttask.ai;

import com.smarttask.common.ApiResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {
    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    public record PlanBody(@NotBlank String idea, String projectName) {}
    public record DescBody(@NotBlank String title, String context) {}
    public record SummaryBody(Long projectId, String period) {}

    @GetMapping("/status")
    public ApiResponse<Map<String, Object>> status() {
        return ApiResponse.ok(aiService.status());
    }

    @PostMapping("/project-plan")
    public ApiResponse<Map<String, Object>> projectPlan(@Valid @RequestBody PlanBody body) {
        return ApiResponse.ok(aiService.projectPlan(body.idea()));
    }

    @PostMapping("/task-breakdown")
    public ApiResponse<Map<String, Object>> taskBreakdown(@Valid @RequestBody PlanBody body) {
        return ApiResponse.ok(aiService.projectPlan(body.idea()));
    }

    @PostMapping("/task-description")
    public ApiResponse<Map<String, Object>> taskDescription(@Valid @RequestBody DescBody body) {
        return ApiResponse.ok(aiService.taskDescription(body.title()));
    }

    @GetMapping("/risks")
    public ApiResponse<Map<String, Object>> risks(@RequestParam(required = false) Long projectId) {
        return ApiResponse.ok(aiService.risks(projectId));
    }

    @GetMapping("/productivity-insights")
    public ApiResponse<Map<String, Object>> productivityInsights() {
        return ApiResponse.ok(aiService.productivityInsights());
    }

    @PostMapping("/project-summary")
    public ApiResponse<Map<String, Object>> projectSummary(@RequestBody SummaryBody body) {
        return ApiResponse.ok(aiService.projectSummary(body.projectId(), body.period() != null ? body.period() : "WEEKLY"));
    }

    @GetMapping("/priority-recommendations")
    public ApiResponse<Map<String, Object>> priorityRecommendations() {
        return ApiResponse.ok(aiService.priorityRecommendations());
    }
}
