package com.smarttask.teams;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TeamRepository extends JpaRepository<TeamEntity, Long> {
    List<TeamEntity> findByDepartmentId(Long departmentId);
    List<TeamEntity> findByTeamLeaderId(Long teamLeaderId);
}
