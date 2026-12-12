package com.smarttask.comments;

import com.smarttask.collaboration.CollaborationRepositories.TaskCommentRepository;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.notifications.NotificationService;
import com.smarttask.security.AccessControlService;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/comments")
public class CommentController {
    private final TaskCommentRepository commentRepo;
    private final TaskRepository taskRepo;
    private final UserRepository userRepo;
    private final AccessControlService accessControl;
    private final NotificationService notificationService;

    public CommentController(
            TaskCommentRepository commentRepo,
            TaskRepository taskRepo,
            UserRepository userRepo,
            AccessControlService accessControl,
            NotificationService notificationService
    ) {
        this.commentRepo = commentRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
        this.accessControl = accessControl;
        this.notificationService = notificationService;
    }

    public record CommentBody(@NotBlank String content, Long parentCommentId) {}

    @GetMapping("/tasks/{taskId}")
    public ApiResponse<List<Map<String, Object>>> list(@PathVariable Long taskId) {
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        var list = commentRepo.findByTaskIdOrderByCreatedAtAsc(taskId).stream()
                .map(c -> Map.<String, Object>of(
                        "id", c.getId(),
                        "authorId", c.getAuthor().getId(),
                        "authorName", c.getAuthor().getFullName(),
                        "content", c.getContent(),
                        "createdAt", c.getCreatedAt()
                )).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/tasks/{taskId}")
    @Transactional
    public ApiResponse<Map<String, Object>> add(@PathVariable Long taskId, @Valid @RequestBody CommentBody body) {
        TaskEntity task = taskRepo.findById(taskId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        accessControl.requireTaskAccess(accessControl.currentUser(), task);
        UserEntity author = userRepo.findById(accessControl.currentUser().getId()).orElseThrow();

        TaskCommentEntity comment = new TaskCommentEntity();
        comment.setTask(task);
        comment.setAuthor(author);
        comment.setParentCommentId(body.parentCommentId());
        comment.setContent(body.content().trim());
        TaskCommentEntity saved = commentRepo.save(comment);

        task.getAssignees().forEach(a -> {
            if (!a.getUser().getId().equals(author.getId())) {
                notificationService.notifyUser(a.getUser(), "COMMENT_MENTION",
                        "New Comment on " + task.getTaskKey(), author.getFullName() + ": " + body.content(),
                        "TASK", task.getId());
            }
        });

        return ApiResponse.ok("Comment added", Map.of(
                "id", saved.getId(),
                "authorName", author.getFullName(),
                "content", saved.getContent(),
                "createdAt", saved.getCreatedAt()
        ));
    }
}
