package com.smarttask.collaboration;

import com.smarttask.collaboration.CollaborationRepositories.*;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.common.Enums.RoleName;
import com.smarttask.common.FileStorageService;
import com.smarttask.common.PageResponse;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/collaboration")
public class CollaborationController {
    private final ProjectDiscussionRepository discussionRepo;
    private final ProjectDocumentRepository documentRepo;
    private final AnnouncementRepository announcementRepo;
    private final ActivityLogRepository logRepo;
    private final ProjectRepository projectRepo;
    private final UserRepository userRepo;
    private final AccessControlService accessControl;
    private final FileStorageService fileStorage;

    public CollaborationController(
            ProjectDiscussionRepository discussionRepo,
            ProjectDocumentRepository documentRepo,
            AnnouncementRepository announcementRepo,
            ActivityLogRepository logRepo,
            ProjectRepository projectRepo,
            UserRepository userRepo,
            AccessControlService accessControl,
            FileStorageService fileStorage
    ) {
        this.discussionRepo = discussionRepo;
        this.documentRepo = documentRepo;
        this.announcementRepo = announcementRepo;
        this.logRepo = logRepo;
        this.projectRepo = projectRepo;
        this.userRepo = userRepo;
        this.accessControl = accessControl;
        this.fileStorage = fileStorage;
    }

    public record DiscussionBody(@NotBlank String content, Long parentId) {}
    public record AnnouncementBody(@NotBlank String title, @NotBlank String content, String scope, Long projectId, Long teamId, boolean pinned) {}

    @GetMapping("/projects/{projectId}/discussions")
    public ApiResponse<List<Map<String, Object>>> listDiscussions(@PathVariable Long projectId) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), p);
        var list = discussionRepo.findByProjectIdOrderByCreatedAtDesc(projectId).stream()
                .map(d -> Map.<String, Object>of(
                        "id", d.getId(),
                        "authorName", d.getAuthor().getFullName(),
                        "content", d.getContent(),
                        "createdAt", d.getCreatedAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/projects/{projectId}/discussions")
    @Transactional
    public ApiResponse<Map<String, Object>> addDiscussion(@PathVariable Long projectId, @Valid @RequestBody DiscussionBody body) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), p);
        UserEntity author = userRepo.findById(accessControl.currentUser().getId()).orElseThrow();
        ProjectDiscussionEntity d = new ProjectDiscussionEntity();
        d.setProject(p);
        d.setAuthor(author);
        d.setParentId(body.parentId());
        d.setContent(body.content().trim());
        ProjectDiscussionEntity saved = discussionRepo.save(d);
        return ApiResponse.ok(Map.of("id", saved.getId(), "authorName", author.getFullName(), "content", saved.getContent(), "createdAt", saved.getCreatedAt()));
    }

    @GetMapping("/projects/{projectId}/documents")
    public ApiResponse<List<Map<String, Object>>> listDocuments(@PathVariable Long projectId) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireProjectAccess(current, p);
        var list = documentRepo.findByProjectIdOrderByCreatedAtDesc(projectId).stream()
                .filter(doc -> !current.hasRole(RoleName.CLIENT) || doc.isClientVisible())
                .map(doc -> Map.<String, Object>of(
                        "id", doc.getId(),
                        "title", doc.getTitle(),
                        "docType", doc.getDocType(),
                        "originalFilename", doc.getOriginalFilename(),
                        "clientVisible", doc.isClientVisible(),
                        "createdAt", doc.getCreatedAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/projects/{projectId}/documents")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    @Transactional
    public ApiResponse<Map<String, Object>> uploadDocument(
            @PathVariable Long projectId,
            @RequestParam("file") MultipartFile file,
            @RequestParam("title") String title,
            @RequestParam(defaultValue = "ARCHITECTURE") String docType,
            @RequestParam(defaultValue = "false") boolean clientVisible
    ) {
        ProjectEntity p = projectRepo.findById(projectId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), p);
        UserEntity user = userRepo.findById(accessControl.currentUser().getId()).orElseThrow();
        var stored = fileStorage.store(file, "projects", false);

        ProjectDocumentEntity doc = new ProjectDocumentEntity();
        doc.setProject(p);
        doc.setUploadedBy(user);
        doc.setTitle(title.trim());
        doc.setDocType(docType);
        doc.setClientVisible(clientVisible);
        doc.setOriginalFilename(stored.originalFilename());
        doc.setStoredFilename(stored.storedFilename());
        doc.setContentType(stored.contentType());
        doc.setFileSizeBytes(stored.sizeBytes());
        doc.setStoragePath(stored.storagePath());
        ProjectDocumentEntity saved = documentRepo.save(doc);
        return ApiResponse.ok("Document uploaded", Map.of("id", saved.getId(), "title", saved.getTitle()));
    }

    @GetMapping("/documents/{docId}/download")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long docId) {
        ProjectDocumentEntity doc = documentRepo.findById(docId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Document not found"));
        UserPrincipal current = accessControl.currentUser();
        accessControl.requireProjectAccess(current, doc.getProject());
        if (current.hasRole(RoleName.CLIENT) && !doc.isClientVisible()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Document is not approved for client download");
        }
        Resource res = fileStorage.loadAsResource(doc.getStoragePath());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + doc.getOriginalFilename() + "\"")
                .body(res);
    }

    @GetMapping("/announcements")
    public ApiResponse<List<Map<String, Object>>> listAnnouncements() {
        var list = announcementRepo.findAllByOrderByPinnedDescCreatedAtDesc().stream()
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "title", a.getTitle(),
                        "content", a.getContent(),
                        "scope", a.getScope(),
                        "authorName", a.getAuthor().getFullName(),
                        "createdAt", a.getCreatedAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/announcements")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER','TECHNICAL_ARCHITECT','TEAM_LEADER')")
    public ApiResponse<Map<String, Object>> createAnnouncement(@Valid @RequestBody AnnouncementBody body) {
        UserEntity author = userRepo.findById(accessControl.currentUser().getId()).orElseThrow();
        AnnouncementEntity a = new AnnouncementEntity();
        a.setAuthor(author);
        a.setTitle(body.title().trim());
        a.setContent(body.content().trim());
        a.setScope(body.scope() != null ? body.scope() : "ORGANIZATION");
        a.setProjectId(body.projectId());
        a.setTeamId(body.teamId());
        a.setPinned(body.pinned());
        AnnouncementEntity saved = announcementRepo.save(a);
        return ApiResponse.ok("Announcement published", Map.of("id", saved.getId(), "title", saved.getTitle()));
    }

    @GetMapping("/activity-logs")
    @PreAuthorize("hasAnyRole('CEO','PROJECT_MANAGER')")
    public ApiResponse<PageResponse<Map<String, Object>>> activityLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        var result = logRepo.findAllByOrderByCreatedAtDesc(PageRequest.of(page, Math.min(size, 100)));
        return ApiResponse.ok(PageResponse.from(result, l -> Map.<String, Object>of(
                "id", l.getId(),
                "entityType", l.getEntityType(),
                "entityId", l.getEntityId() != null ? l.getEntityId() : 0L,
                "action", l.getAction(),
                "details", l.getDetails() != null ? l.getDetails() : "",
                "actorName", l.getActor() != null ? l.getActor().getFullName() : "System",
                "createdAt", l.getCreatedAt()
        )));
    }
}
