package com.smarttask.milestones;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MilestoneRepository extends JpaRepository<MilestoneEntity, Long> {
    List<MilestoneEntity> findByProjectIdOrderByDueDateAsc(Long projectId);
}
