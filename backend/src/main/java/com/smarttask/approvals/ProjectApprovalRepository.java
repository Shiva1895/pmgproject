package com.smarttask.approvals;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProjectApprovalRepository extends JpaRepository<ProjectApprovalEntity, Long> {
    List<ProjectApprovalEntity> findByProjectIdOrderByCreatedAtDesc(Long projectId);
}
