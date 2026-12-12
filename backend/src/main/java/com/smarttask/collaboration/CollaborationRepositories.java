package com.smarttask.collaboration;

import com.smarttask.calendar.MeetingEntity;
import com.smarttask.comments.TaskCommentEntity;
import com.smarttask.notifications.NotificationEntity;
import com.smarttask.time_tracking.TimeEntryEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CollaborationRepositories {
    interface TaskCommentRepository extends JpaRepository<TaskCommentEntity, Long> {
        List<TaskCommentEntity> findByTaskIdOrderByCreatedAtAsc(Long taskId);
        long countByTaskId(Long taskId);
    }
    interface ProjectDiscussionRepository extends JpaRepository<ProjectDiscussionEntity, Long> {
        List<ProjectDiscussionEntity> findByProjectIdOrderByCreatedAtDesc(Long projectId);
    }
    interface ProjectDocumentRepository extends JpaRepository<ProjectDocumentEntity, Long> {
        List<ProjectDocumentEntity> findByProjectIdOrderByCreatedAtDesc(Long projectId);
    }
    interface AnnouncementRepository extends JpaRepository<AnnouncementEntity, Long> {
        List<AnnouncementEntity> findAllByOrderByPinnedDescCreatedAtDesc();
    }
    interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
        List<NotificationEntity> findTop40ByRecipientIdOrderByCreatedAtDesc(Long recipientId);
        long countByRecipientIdAndReadFalse(Long recipientId);
    }
    interface TimeEntryRepository extends JpaRepository<TimeEntryEntity, Long> {
        List<TimeEntryEntity> findByUserIdOrderByWorkDateDesc(Long userId);
        List<TimeEntryEntity> findByTaskIdOrderByWorkDateDesc(Long taskId);
    }
    interface MeetingRepository extends JpaRepository<MeetingEntity, Long> {
        List<MeetingEntity> findAllByOrderByStartTimeAsc();
    }
    interface ActivityLogRepository extends JpaRepository<ActivityLogEntity, Long> {
        Page<ActivityLogEntity> findAllByOrderByCreatedAtDesc(Pageable pageable);
    }
}
