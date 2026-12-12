package com.smarttask.config;

import com.smarttask.clients.ClientRequestEntity;
import com.smarttask.clients.ClientRequestRepository;
import com.smarttask.collaboration.AnnouncementEntity;
import com.smarttask.collaboration.CollaborationRepositories.AnnouncementRepository;
import com.smarttask.common.Enums.*;
import com.smarttask.departments.DepartmentEntity;
import com.smarttask.departments.DepartmentRepository;
import com.smarttask.milestones.MilestoneEntity;
import com.smarttask.milestones.MilestoneRepository;
import com.smarttask.notifications.NotificationService;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectMemberEntity;
import com.smarttask.projects.ProjectMemberRepository;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.roles.RoleEntity;
import com.smarttask.roles.RoleRepository;
import com.smarttask.tasks.SubtaskEntity;
import com.smarttask.tasks.TaskAssigneeEntity;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.teams.TeamEntity;
import com.smarttask.teams.TeamMemberEntity;
import com.smarttask.teams.TeamRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Set;

@Component
public class DemoDataSeeder implements CommandLineRunner {
    private final boolean seedEnabled;
    private final UserRepository userRepo;
    private final RoleRepository roleRepo;
    private final DepartmentRepository deptRepo;
    private final TeamRepository teamRepo;
    private final ClientRequestRepository clientReqRepo;
    private final ProjectRepository projectRepo;
    private final ProjectMemberRepository projectMemberRepo;
    private final MilestoneRepository milestoneRepo;
    private final TaskRepository taskRepo;
    private final AnnouncementRepository announcementRepo;
    private final NotificationService notificationService;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(
            @Value("${app.seed.demo-enabled:true}") boolean seedEnabled,
            UserRepository userRepo,
            RoleRepository roleRepo,
            DepartmentRepository deptRepo,
            TeamRepository teamRepo,
            ClientRequestRepository clientReqRepo,
            ProjectRepository projectRepo,
            ProjectMemberRepository projectMemberRepo,
            MilestoneRepository milestoneRepo,
            TaskRepository taskRepo,
            AnnouncementRepository announcementRepo,
            NotificationService notificationService,
            PasswordEncoder passwordEncoder
    ) {
        this.seedEnabled = seedEnabled;
        this.userRepo = userRepo;
        this.roleRepo = roleRepo;
        this.deptRepo = deptRepo;
        this.teamRepo = teamRepo;
        this.clientReqRepo = clientReqRepo;
        this.projectRepo = projectRepo;
        this.projectMemberRepo = projectMemberRepo;
        this.milestoneRepo = milestoneRepo;
        this.taskRepo = taskRepo;
        this.announcementRepo = announcementRepo;
        this.notificationService = notificationService;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedEnabled || userRepo.count() > 0) return;

        String defaultHash = passwordEncoder.encode("SmartTask@2026");

        DepartmentEntity pmDept = deptRepo.findByCode("PROJECT_MANAGEMENT").orElse(null);
        DepartmentEntity beDept = deptRepo.findByCode("BACKEND_DEVELOPMENT").orElse(null);
        DepartmentEntity feDept = deptRepo.findByCode("FRONTEND_DEVELOPMENT").orElse(null);

        UserEntity ceo = createUser("ceo@smarttask.dev", "ceo", "Aarav", "Mehta", "Chief Executive Officer", "CEO", pmDept, defaultHash, "Strategy,Governance");
        UserEntity pm = createUser("pm@smarttask.dev", "pm", "Priya", "Nair", "Senior Project Manager", "PROJECT_MANAGER", pmDept, defaultHash, "Agile,Scrum,Delivery");
        UserEntity ta = createUser("ta@smarttask.dev", "ta", "Vikram", "Rao", "Principal Technical Architect", "TECHNICAL_ARCHITECT", beDept, defaultHash, "Java,Spring Boot,PostgreSQL");
        UserEntity lead = createUser("lead@smarttask.dev", "lead", "Neha", "Kapoor", "Engineering Team Lead", "TEAM_LEADER", feDept, defaultHash, "React,TypeScript,UI Architecture");
        UserEntity dev = createUser("dev@smarttask.dev", "dev", "Rohan", "Verma", "Full-Stack Developer", "TEAM_MEMBER", beDept, defaultHash, "Java,React,Docker");
        UserEntity client = createUser("client@smarttask.dev", "client", "Elena", "Rostova", "VP Product (Client)", "CLIENT", null, defaultHash, "Product Strategy");

        TeamEntity coreTeam = new TeamEntity();
        coreTeam.setDepartment(beDept != null ? beDept : deptRepo.findAll().get(0));
        coreTeam.setName("Core Platform Squad");
        coreTeam.setDescription("Full-stack enterprise platform delivery squad");
        coreTeam.setTeamLeader(lead);
        coreTeam = teamRepo.save(coreTeam);
        addTeamMember(coreTeam, lead, "LEADER");
        addTeamMember(coreTeam, dev, "MEMBER");

        ClientRequestEntity pendingReq = new ClientRequestEntity();
        pendingReq.setRequestCode("REQ-2026-001");
        pendingReq.setClient(client);
        pendingReq.setTitle("AI Customer Support Triage Portal");
        pendingReq.setDescription("Build an automated ticket routing and SLA tracking portal for enterprise support teams.");
        pendingReq.setBusinessGoals("Reduce ticket response latency by 40%");
        pendingReq.setPriority(Priority.HIGH);
        pendingReq.setDesiredDeadline(LocalDate.now().plusDays(45));
        clientReqRepo.save(pendingReq);

        ProjectEntity project = new ProjectEntity();
        project.setProjectKey("STPM-01");
        project.setName("Enterprise SaaS Modernization");
        project.setDescription("Migrate legacy workflow tools into a unified RBAC-governed project & task platform.");
        project.setObjectives("Deliver Kanban boards, real-time notifications, analytics, and PDF/CSV reporting.");
        project.setProjectCategory("Enterprise SaaS");
        project.setTechnologyStack("React, TypeScript, Spring Boot 3, PostgreSQL, WebSockets");
        project.setClient(client);
        project.setProjectManager(pm);
        project.setTechnicalArchitect(ta);
        project.setCreatedBy(ceo);
        project.setStatus(ProjectStatus.IN_PROGRESS);
        project.setPriority(Priority.HIGH);
        project.setStartDate(LocalDate.now().minusDays(14));
        project.setDeadline(LocalDate.now().plusDays(30));
        project.setProgressPercentage(33);
        project = projectRepo.save(project);

        addProjMember(project, pm, coreTeam, "PM");
        addProjMember(project, ta, coreTeam, "TA");
        addProjMember(project, lead, coreTeam, "TEAM_LEADER");
        addProjMember(project, dev, coreTeam, "MEMBER");
        addProjMember(project, client, null, "CLIENT_OBSERVER");

        MilestoneEntity ms1 = new MilestoneEntity();
        ms1.setProject(project);
        ms1.setOwner(pm);
        ms1.setTitle("Phase 1: Core RBAC & Kanban Engine");
        ms1.setDueDate(LocalDate.now().plusDays(12));
        ms1.setStatus(MilestoneStatus.IN_PROGRESS);
        ms1 = milestoneRepo.save(ms1);

        TaskEntity t1 = createTask(project, ms1, coreTeam, "STPM-01-T1", "Implement JWT & Refresh Token Rotation",
                TaskStatus.COMPLETED, Priority.CRITICAL, 100, new BigDecimal("8.00"), Instant.now().minus(2, ChronoUnit.DAYS), true, ceo, dev);
        TaskEntity t2 = createTask(project, ms1, coreTeam, "STPM-01-T2", "Build Drag-and-Drop Kanban Workspace",
                TaskStatus.IN_REVIEW, Priority.HIGH, 90, new BigDecimal("12.00"), Instant.now().plus(3, ChronoUnit.DAYS), false, pm, dev);
        TaskEntity t3 = createTask(project, ms1, coreTeam, "STPM-01-T3", "Configure PostgreSQL Audit Indexes",
                TaskStatus.IN_PROGRESS, Priority.HIGH, 50, new BigDecimal("6.00"), Instant.now().minus(1, ChronoUnit.DAYS), true, ta, dev);

        SubtaskEntity sub1 = new SubtaskEntity();
        sub1.setTask(t2);
        sub1.setTitle("Connect dnd-kit drop handler to PATCH /tasks/{id}/status");
        sub1.setCompleted(true);
        t2.getSubtasks().add(sub1);
        taskRepo.save(t2);

        AnnouncementEntity ann = new AnnouncementEntity();
        ann.setAuthor(ceo);
        ann.setScope("ORGANIZATION");
        ann.setTitle("Q4 Enterprise Delivery Milestone Review");
        ann.setContent("All Project Managers and Technical Architects should ensure milestone risks are reviewed ahead of Friday's executive sync.");
        ann.setPinned(true);
        announcementRepo.save(ann);

        notificationService.notifyUser(dev, "TASK_ASSIGNED", "Task Assigned: " + t2.getTaskKey(),
                t2.getTitle(), "TASK", t2.getId());
        notificationService.notifyUser(lead, "APPROVAL", "Task Awaiting Review",
                t2.getTaskKey() + " was submitted for your review", "TASK", t2.getId());
    }

    private UserEntity createUser(String email, String username, String first, String last, String designation,
                                  String roleName, DepartmentEntity dept, String hash, String skills) {
        UserEntity u = new UserEntity();
        u.setEmail(email);
        u.setUsername(username);
        u.setFirstName(first);
        u.setLastName(last);
        u.setDesignation(designation);
        u.setDepartment(dept);
        u.setPasswordHash(hash);
        u.setSkills(skills);
        u.setEmailVerified(true);
        RoleEntity role = roleRepo.findByName(roleName).orElseThrow();
        u.setRoles(Set.of(role));
        return userRepo.save(u);
    }

    private void addTeamMember(TeamEntity team, UserEntity user, String role) {
        TeamMemberEntity tm = new TeamMemberEntity();
        tm.setTeam(team);
        tm.setUser(user);
        tm.setMemberRole(role);
        team.getMembers().add(tm);
        teamRepo.save(team);
    }

    private void addProjMember(ProjectEntity project, UserEntity user, TeamEntity team, String role) {
        ProjectMemberEntity pm = new ProjectMemberEntity();
        pm.setProject(project);
        pm.setUser(user);
        pm.setTeam(team);
        pm.setProjectRole(role);
        projectMemberRepo.save(pm);
    }

    private TaskEntity createTask(ProjectEntity project, MilestoneEntity ms, TeamEntity team, String key, String title,
                                  TaskStatus status, Priority priority, int progress, BigDecimal estHours,
                                  Instant due, boolean tech, UserEntity creator, UserEntity assignee) {
        TaskEntity t = new TaskEntity();
        t.setTaskKey(key);
        t.setProject(project);
        t.setMilestone(ms);
        t.setTeam(team);
        t.setTitle(title);
        t.setDescription("Enterprise implementation task for " + title);
        t.setStatus(status);
        t.setPriority(priority);
        t.setProgressPercentage(progress);
        t.setEstimatedHours(estHours);
        t.setDueDate(due);
        t.setTechnicalTask(tech);
        t.setCreatedBy(creator);
        TaskEntity saved = taskRepo.save(t);
        TaskAssigneeEntity ta = new TaskAssigneeEntity();
        ta.setTask(saved);
        ta.setUser(assignee);
        saved.getAssignees().add(ta);
        return taskRepo.save(saved);
    }
}
