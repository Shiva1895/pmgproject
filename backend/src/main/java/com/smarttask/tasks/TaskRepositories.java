package com.smarttask.tasks;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TaskRepositories {
    interface SubtaskRepository extends JpaRepository<SubtaskEntity, Long> {}
    interface TaskDependencyRepository extends JpaRepository<TaskDependencyEntity, Long> {
        List<TaskDependencyEntity> findByTaskId(Long taskId);
        boolean existsByTaskIdAndDependsOnTaskId(Long taskId, Long dependsOnTaskId);
    }
    interface TaskAttachmentRepository extends JpaRepository<TaskAttachmentEntity, Long> {
        List<TaskAttachmentEntity> findByTaskIdOrderByCreatedAtDesc(Long taskId);
    }
}
