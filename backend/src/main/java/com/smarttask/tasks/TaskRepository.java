package com.smarttask.tasks;

import com.smarttask.common.Enums.Priority;
import com.smarttask.common.Enums.TaskStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface TaskRepository extends JpaRepository<TaskEntity, Long> {
    long countByProjectId(Long projectId);
    long countByProjectIdAndStatus(Long projectId, TaskStatus status);
    List<TaskEntity> findByProjectId(Long projectId);
    List<TaskEntity> findByStatus(TaskStatus status);

    @Query("""
        SELECT DISTINCT t FROM TaskEntity t
        LEFT JOIN t.assignees ta
        WHERE (:userId IS NULL OR ta.user.id = :userId)
        ORDER BY t.dueDate ASC NULLS LAST, t.id DESC
    """)
    List<TaskEntity> findByAssigneeUserId(@Param("userId") Long userId);

    @Query("""
        SELECT DISTINCT t FROM TaskEntity t
        LEFT JOIN t.assignees ta
        LEFT JOIN ProjectMemberEntity pm ON pm.project.id = t.project.id
        WHERE (:projectId IS NULL OR t.project.id = :projectId)
          AND (:priority IS NULL OR t.priority = :priority)
          AND (:status IS NULL OR t.status = :status)
          AND (:q IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(t.taskKey) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:scopeUserId IS NULL
               OR ta.user.id = :scopeUserId
               OR t.project.projectManager.id = :scopeUserId
               OR t.project.technicalArchitect.id = :scopeUserId
               OR pm.user.id = :scopeUserId)
        ORDER BY t.kanbanOrder ASC, t.id DESC
    """)
    Page<TaskEntity> findScopedTasks(
            @Param("scopeUserId") Long scopeUserId,
            @Param("projectId") Long projectId,
            @Param("priority") Priority priority,
            @Param("status") TaskStatus status,
            @Param("q") String q,
            Pageable pageable
    );
}
