package com.smarttask.common;

public final class Enums {
    private Enums() {}

    public enum RoleName {
        CEO, PROJECT_MANAGER, TECHNICAL_ARCHITECT, TEAM_LEADER, TEAM_MEMBER, CLIENT
    }

    public enum ProjectStatus {
        PLANNING, NOT_STARTED, IN_PROGRESS, ON_HOLD, UNDER_REVIEW, COMPLETED, CANCELLED
    }

    public enum Priority {
        LOW, MEDIUM, HIGH, CRITICAL
    }

    public enum TaskStatus {
        BACKLOG, TODO, IN_PROGRESS, IN_REVIEW, BLOCKED, COMPLETED
    }

    public enum MilestoneStatus {
        PENDING, IN_PROGRESS, COMPLETED, DELAYED
    }

    public enum ClientRequestStatus {
        SUBMITTED, UNDER_CEO_REVIEW, DISCUSSION_IN_PROGRESS, APPROVED, REJECTED, CONVERTED_TO_PROJECT
    }
}
