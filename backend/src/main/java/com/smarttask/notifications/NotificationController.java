package com.smarttask.notifications;

import com.smarttask.collaboration.CollaborationRepositories.NotificationRepository;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.security.AccessControlService;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final NotificationRepository notificationRepo;
    private final AccessControlService accessControl;

    public NotificationController(NotificationRepository notificationRepo, AccessControlService accessControl) {
        this.notificationRepo = notificationRepo;
        this.accessControl = accessControl;
    }

    @GetMapping
    public ApiResponse<List<NotificationEntity>> list() {
        return ApiResponse.ok(notificationRepo.findTop40ByRecipientIdOrderByCreatedAtDesc(accessControl.currentUser().getId()));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> unreadCount() {
        long count = notificationRepo.countByRecipientIdAndReadFalse(accessControl.currentUser().getId());
        return ApiResponse.ok(Map.of("count", count));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ApiResponse<Void> markRead(@PathVariable Long id) {
        NotificationEntity n = notificationRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getRecipient().getId().equals(accessControl.currentUser().getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        n.setRead(true);
        n.setReadAt(Instant.now());
        notificationRepo.save(n);
        return ApiResponse.ok("Marked read", null);
    }

    @PatchMapping("/read-all")
    @Transactional
    public ApiResponse<Void> markAllRead() {
        Long uid = accessControl.currentUser().getId();
        notificationRepo.findTop40ByRecipientIdOrderByCreatedAtDesc(uid).stream()
                .filter(n -> !n.isRead())
                .forEach(n -> {
                    n.setRead(true);
                    n.setReadAt(Instant.now());
                    notificationRepo.save(n);
                });
        return ApiResponse.ok("All marked read", null);
    }
}
