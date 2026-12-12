package com.smarttask.teams;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TeamMemberRepository extends JpaRepository<TeamMemberEntity, Long> {
    List<TeamMemberEntity> findByUserId(Long userId);
    Optional<TeamMemberEntity> findByTeamIdAndUserId(Long teamId, Long userId);
}
