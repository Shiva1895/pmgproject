package com.smarttask.teams;

import com.smarttask.users.UserEntity;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "team_members")
public class TeamMemberEntity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "team_id", nullable = false)
    private TeamEntity team;

    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "user_id", nullable = false)
    private UserEntity user;

    @Column(name = "member_role", nullable = false, length = 30)
    private String memberRole = "MEMBER";

    @Column(name = "weekly_capacity_hours", nullable = false, precision = 5, scale = 2)
    private BigDecimal weeklyCapacityHours = new BigDecimal("40.00");

    @Column(name = "joined_at", nullable = false)
    private Instant joinedAt = Instant.now();

    public Long getId() { return id; }
    public TeamEntity getTeam() { return team; }
    public void setTeam(TeamEntity team) { this.team = team; }
    public UserEntity getUser() { return user; }
    public void setUser(UserEntity user) { this.user = user; }
    public String getMemberRole() { return memberRole; }
    public void setMemberRole(String memberRole) { this.memberRole = memberRole; }
    public BigDecimal getWeeklyCapacityHours() { return weeklyCapacityHours; }
    public void setWeeklyCapacityHours(BigDecimal weeklyCapacityHours) { this.weeklyCapacityHours = weeklyCapacityHours; }
}
