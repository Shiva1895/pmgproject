package com.smarttask.projects;

import com.smarttask.common.Enums.ProjectStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProjectRepository extends JpaRepository<ProjectEntity, Long> {
    Optional<ProjectEntity> findByProjectKey(String projectKey);
    boolean existsByProjectKeyIgnoreCase(String projectKey);

    @Query("""
        SELECT DISTINCT p FROM ProjectEntity p
        LEFT JOIN ProjectMemberEntity pm ON pm.project.id = p.id
        WHERE p.archived = :archived
          AND (:status IS NULL OR p.status = :status)
          AND (:q IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(p.projectKey) LIKE LOWER(CONCAT('%', :q, '%')))
          AND (:userId IS NULL
               OR p.projectManager.id = :userId
               OR p.technicalArchitect.id = :userId
               OR p.client.id = :userId
               OR pm.user.id = :userId)
        ORDER BY p.id DESC
    """)
    Page<ProjectEntity> findScopedProjects(
            @Param("userId") Long userId,
            @Param("status") ProjectStatus status,
            @Param("archived") boolean archived,
            @Param("q") String q,
            Pageable pageable
    );

    List<ProjectEntity> findByArchivedFalse();
}
