package com.smarttask.approvals;

import com.smarttask.projects.ProjectEntity;
import com.smarttask.users.UserEntity;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "project_approvals")
public class ProjectApprovalEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "project_id", nullable = false)
    private ProjectEntity project;

    @Column(nullable = false, length = 50)
    private String stage;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "approver_id")
    private UserEntity approver;

    @Column(nullable = false, length = 30)
    private String decision = "PENDING";

    @Column(columnDefinition = "TEXT")
    private String remarks;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public ProjectEntity getProject() { return project; }
    public void setProject(ProjectEntity project) { this.project = project; }
    public String getStage() { return stage; }
    public void setStage(String stage) { this.stage = stage; }
    public UserEntity getApprover() { return approver; }
    public void setApprover(UserEntity approver) { this.approver = approver; }
    public String getDecision() { return decision; }
    public void setDecision(String decision) { this.decision = decision; }
    public String getRemarks() { return remarks; }
    public void setRemarks(String remarks) { this.remarks = remarks; }
    public Instant getDecidedAt() { return decidedAt; }
    public void setDecidedAt(Instant decidedAt) { this.decidedAt = decidedAt; }
}
