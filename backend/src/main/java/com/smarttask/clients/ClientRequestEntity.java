package com.smarttask.clients;

import com.smarttask.common.Enums.ClientRequestStatus;
import com.smarttask.common.Enums.Priority;
import com.smarttask.users.UserEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "client_requests")
public class ClientRequestEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "request_code", nullable = false, unique = true, length = 40)
    private String requestCode;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "client_id", nullable = false)
    private UserEntity client;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "business_goals", columnDefinition = "TEXT")
    private String businessGoals;

    @Column(name = "expected_budget", precision = 12, scale = 2)
    private BigDecimal expectedBudget;

    @Column(name = "desired_deadline")
    private LocalDate desiredDeadline;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Priority priority = Priority.MEDIUM;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private ClientRequestStatus status = ClientRequestStatus.SUBMITTED;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reviewed_by_ceo_id")
    private UserEntity reviewedByCeo;

    @Column(name = "review_notes", columnDefinition = "TEXT")
    private String reviewNotes;

    @Column(name = "converted_project_id")
    private Long convertedProjectId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() { this.updatedAt = Instant.now(); }

    public Long getId() { return id; }
    public String getRequestCode() { return requestCode; }
    public void setRequestCode(String requestCode) { this.requestCode = requestCode; }
    public UserEntity getClient() { return client; }
    public void setClient(UserEntity client) { this.client = client; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getBusinessGoals() { return businessGoals; }
    public void setBusinessGoals(String businessGoals) { this.businessGoals = businessGoals; }
    public BigDecimal getExpectedBudget() { return expectedBudget; }
    public void setExpectedBudget(BigDecimal expectedBudget) { this.expectedBudget = expectedBudget; }
    public LocalDate getDesiredDeadline() { return desiredDeadline; }
    public void setDesiredDeadline(LocalDate desiredDeadline) { this.desiredDeadline = desiredDeadline; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public ClientRequestStatus getStatus() { return status; }
    public void setStatus(ClientRequestStatus status) { this.status = status; }
    public UserEntity getReviewedByCeo() { return reviewedByCeo; }
    public void setReviewedByCeo(UserEntity reviewedByCeo) { this.reviewedByCeo = reviewedByCeo; }
    public String getReviewNotes() { return reviewNotes; }
    public void setReviewNotes(String reviewNotes) { this.reviewNotes = reviewNotes; }
    public Long getConvertedProjectId() { return convertedProjectId; }
    public void setConvertedProjectId(Long convertedProjectId) { this.convertedProjectId = convertedProjectId; }
    public Instant getCreatedAt() { return createdAt; }
}
