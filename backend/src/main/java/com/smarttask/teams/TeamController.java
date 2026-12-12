package com.smarttask.teams;

import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.departments.DepartmentEntity;
import com.smarttask.departments.DepartmentRepository;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/teams")
public class TeamController {
    private final TeamRepository teamRepo;
    private final TeamMemberRepository memberRepo;
    private final DepartmentRepository deptRepo;
    private final UserRepository userRepo;
    private final TaskRepository taskRepo;

    public TeamController(
            TeamRepository teamRepo,
            TeamMemberRepository memberRepo,
            DepartmentRepository deptRepo,
            UserRepository userRepo,
            TaskRepository taskRepo
    ) {
        this.teamRepo = teamRepo;
        this.memberRepo = memberRepo;
        this.deptRepo = deptRepo;
        this.userRepo = userRepo;
        this.taskRepo = taskRepo;
    }

    public record TeamMemberDto(Long id, Long userId, String fullName, String email, String designation, String memberRole, BigDecimal weeklyCapacityHours, double assignedHours) {}
    public record TeamDto(Long id, Long departmentId, String departmentName, String name, String description, Long teamLeaderId, String teamLeaderName, boolean active, int memberCount, List<TeamMemberDto> members) {}
    public record CreateTeamRequest(@NotNull Long departmentId, @NotBlank String name, String description, Long teamLeaderId) {}
    public record AddMemberRequest(@NotNull Long userId, String memberRole, BigDecimal weeklyCapacityHours) {}

    @GetMapping
    public ApiResponse<List<TeamDto>> list(@RequestParam(required = false) Long departmentId) {
        List<TeamEntity> teams = departmentId != null ? teamRepo.findByDepartmentId(departmentId) : teamRepo.findAll();
        return ApiResponse.ok(teams.stream().map(this::toDto).toList());
    }

    @GetMapping("/{id}")
    public ApiResponse<TeamDto> get(@PathVariable Long id) {
        return ApiResponse.ok(toDto(teamRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"))));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    @Transactional
    public ApiResponse<TeamDto> create(@Valid @RequestBody CreateTeamRequest req) {
        DepartmentEntity dept = deptRepo.findById(req.departmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Department not found"));
        TeamEntity team = new TeamEntity();
        team.setDepartment(dept);
        team.setName(req.name().trim());
        team.setDescription(req.description());
        if (req.teamLeaderId() != null) {
            UserEntity leader = userRepo.findById(req.teamLeaderId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team leader not found"));
            team.setTeamLeader(leader);
        }
        TeamEntity saved = teamRepo.save(team);
        if (saved.getTeamLeader() != null) {
            addMemberInternal(saved, saved.getTeamLeader(), "LEADER", new BigDecimal("40.00"));
        }
        return ApiResponse.ok("Team created", toDto(saved));
    }

    @PostMapping("/{id}/members")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TEAM_LEADER')")
    @Transactional
    public ApiResponse<TeamDto> addMember(@PathVariable Long id, @Valid @RequestBody AddMemberRequest req) {
        TeamEntity team = teamRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        UserEntity user = userRepo.findById(req.userId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
        addMemberInternal(team, user, req.memberRole() != null ? req.memberRole() : "MEMBER",
                req.weeklyCapacityHours() != null ? req.weeklyCapacityHours() : new BigDecimal("40.00"));
        return ApiResponse.ok("Member added", toDto(teamRepo.findById(id).orElseThrow()));
    }

    @DeleteMapping("/{id}/members/{userId}")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TEAM_LEADER')")
    @Transactional
    public ApiResponse<TeamDto> removeMember(@PathVariable Long id, @PathVariable Long userId) {
        TeamMemberEntity tm = memberRepo.findByTeamIdAndUserId(id, userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team member not found"));
        memberRepo.delete(tm);
        return ApiResponse.ok("Member removed", toDto(teamRepo.findById(id).orElseThrow()));
    }

    private void addMemberInternal(TeamEntity team, UserEntity user, String role, BigDecimal capacity) {
        if (memberRepo.findByTeamIdAndUserId(team.getId(), user.getId()).isPresent()) return;
        TeamMemberEntity tm = new TeamMemberEntity();
        tm.setTeam(team);
        tm.setUser(user);
        tm.setMemberRole(role);
        tm.setWeeklyCapacityHours(capacity);
        memberRepo.save(tm);
        team.getMembers().add(tm);
    }

    private TeamDto toDto(TeamEntity t) {
        var members = t.getMembers().stream().map(m -> {
            double assigned = taskRepo.findByAssigneeUserId(m.getUser().getId()).stream()
                    .filter(task -> task.getStatus() != com.smarttask.common.Enums.TaskStatus.COMPLETED)
                    .mapToDouble(task -> task.getEstimatedHours() != null ? task.getEstimatedHours().doubleValue() : 4.0)
                    .sum();
            return new TeamMemberDto(
                    m.getId(),
                    m.getUser().getId(),
                    m.getUser().getFullName(),
                    m.getUser().getEmail(),
                    m.getUser().getDesignation(),
                    m.getMemberRole(),
                    m.getWeeklyCapacityHours(),
                    assigned
            );
        }).toList();
        return new TeamDto(
                t.getId(),
                t.getDepartment().getId(),
                t.getDepartment().getName(),
                t.getName(),
                t.getDescription(),
                t.getTeamLeader() != null ? t.getTeamLeader().getId() : null,
                t.getTeamLeader() != null ? t.getTeamLeader().getFullName() : null,
                t.isActive(),
                members.size(),
                members
        );
    }
}
