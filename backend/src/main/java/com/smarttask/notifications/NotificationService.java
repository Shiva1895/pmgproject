package com.smarttask.notifications;

import com.smarttask.collaboration.CollaborationRepositories.NotificationRepository;
import com.smarttask.users.UserEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class NotificationService {
    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(NotificationRepository notificationRepository, SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public void notifyUser(UserEntity recipient, String category, String title, String message, String refType, Long refId) {
        if (recipient == null) return;
        NotificationEntity n = new NotificationEntity();
        n.setRecipient(recipient);
        n.setCategory(category);
        n.setTitle(title);
        n.setMessage(message);
        n.setReferenceType(refType);
        n.setReferenceId(refId);
        notificationRepository.save(n);

        try {
            messagingTemplate.convertAndSend(
                    "/topic/notifications/" + recipient.getId(),
                    Map.of("id", n.getId(), "category", category, "title", title, "message", message)
            );
        } catch (Exception ignored) {
            // Persisted in DB even if WebSocket client is offline
        }
    }
}
