package com.smarttask.collaboration;

import com.smarttask.collaboration.CollaborationRepositories.ActivityLogRepository;
import com.smarttask.users.UserEntity;
import org.springframework.stereotype.Service;

@Service
public class ActivityLogService {
    private final ActivityLogRepository activityLogRepository;

    public ActivityLogService(ActivityLogRepository activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }

    public void log(UserEntity actor, String entityType, Long entityId, String action, String details) {
        ActivityLogEntity entry = new ActivityLogEntity();
        entry.setActor(actor);
        entry.setEntityType(entityType);
        entry.setEntityId(entityId);
        entry.setAction(action);
        entry.setDetails(details);
        activityLogRepository.save(entry);
    }
}
