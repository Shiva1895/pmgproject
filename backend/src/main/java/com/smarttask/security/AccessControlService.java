package com.smarttask.security;

import com.smarttask.common.ApiException;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectMemberRepository;
import com.smarttask.tasks.TaskEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class AccessControlService {
    private final ProjectMemberRepository projectMemberRepository;

    public AccessControlService(ProjectMemberRepository projectMemberRepository) {
        this.projectMemberRepository = projectMemberRepository;
    }

    public UserPrincipal currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof UserPrincipal principal)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return principal;
    }

    public boolean isCeo(UserPrincipal user) {
        return user.hasRole(RoleName.CEO);
    }

    public boolean canAccessProject(UserPrincipal user, ProjectEntity project) {
        if (isCeo(user)) return true;
        Long uid = user.getId();
        if (project.getProjectManager() != null && uid.equals(project.getProjectManager().getId())) return true;
        if (project.getTechnicalArchitect() != null && uid.equals(project.getTechnicalArchitect().getId())) return true;
        if (project.getClient() != null && uid.equals(project.getClient().getId())) return true;
        return projectMemberRepository.existsByProjectIdAndUserId(project.getId(), uid);
    }

    public void requireProjectAccess(UserPrincipal user, ProjectEntity project) {
        if (!canAccessProject(user, project)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this project");
        }
    }

    public void requireProjectManagement(UserPrincipal user, ProjectEntity project) {
        if (isCeo(user)) return;
        if (user.hasRole(RoleName.PROJECT_MANAGER)
                && project.getProjectManager() != null
                && user.getId().equals(project.getProjectManager().getId())) {
            return;
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "Only CEO or assigned Project Manager can modify this project");
    }

    public void requireTaskAccess(UserPrincipal user, TaskEntity task) {
        if (canAccessProject(user, task.getProject())) return;
        boolean assigned = task.getAssignees().stream().anyMatch(a -> a.getUser().getId().equals(user.getId()));
        if (!assigned) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You do not have access to this task");
        }
    }

    public void requireTaskReviewPermission(UserPrincipal user, TaskEntity task) {
        if (isCeo(user)) return;
        if (user.hasRole(RoleName.PROJECT_MANAGER) || user.hasRole(RoleName.TECHNICAL_ARCHITECT) || user.hasRole(RoleName.TEAM_LEADER)) {
            requireTaskAccess(user, task);
            return;
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "Only leadership roles can approve or reject submitted tasks");
    }
}
