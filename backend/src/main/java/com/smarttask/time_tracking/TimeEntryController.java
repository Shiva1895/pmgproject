package com.smarttask.time_tracking;

import com.smarttask.collaboration.CollaborationRepositories.TimeEntryRepository;
import com.smarttask.common.ApiException;
import com.smarttask.common.ApiResponse;
import com.smarttask.security.AccessControlService;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import com.smarttask.users.UserEntity;
import com.smarttask.users.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/time-entries")
public class TimeEntryController {
    private final TimeEntryRepository timeRepo;
    private final TaskRepository taskRepo;
    private final UserRepository userRepo;
    private final AccessControlService accessControl;

    public TimeEntryController(
            TimeEntryRepository timeRepo,
            TaskRepository taskRepo,
            UserRepository userRepo,
            AccessControlService accessControl
    ) {
        this.timeRepo = timeRepo;
        this.taskRepo = taskRepo;
        this.userRepo = userRepo;
        this.accessControl = accessControl;
    }

    public record ManualTimeRequest(
            @NotNull Long taskId,
            @NotNull @DecimalMin("0.1") BigDecimal hoursLogged,
            @NotNull LocalDate workDate,
            String notes
    ) {}

    @GetMapping("/my")
    public ApiResponse<List<Map<String, Object>>> myEntries() {
        var list = timeRepo.findByUserIdOrderByWorkDateDesc(accessControl.currentUser().getId()).stream()
                .map(e -> Map.<String, Object>of(
                        "id", e.getId(),
                        "taskId", e.getTask().getId(),
                        "taskKey", e.getTask().getTaskKey(),
                        "hoursLogged", e.getHoursLogged(),
                        "workDate", e.getWorkDate(),
                        "notes", e.getNotes() != null ? e.getNotes() : ""
                )).toList();
        return ApiResponse.ok(list);
    }

    @PostMapping("/manual")
    @Transactional
    public ApiResponse<Map<String, Object>> logManual(@Valid @RequestBody ManualTimeRequest req) {
        TaskEntity task = taskRepo.findById(req.taskId()).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Task not found"));
        var current = accessControl.currentUser();
        accessControl.requireTaskAccess(current, task);
        UserEntity user = userRepo.findById(current.getId()).orElseThrow();

        TimeEntryEntity entry = new TimeEntryEntity();
        entry.setTask(task);
        entry.setUser(user);
        entry.setHoursLogged(req.hoursLogged());
        entry.setWorkDate(req.workDate());
        entry.setNotes(req.notes());
        TimeEntryEntity saved = timeRepo.save(entry);

        task.setActualHours(task.getActualHours().add(req.hoursLogged()));
        taskRepo.save(task);
        return ApiResponse.ok("Time logged", Map.of("id", saved.getId(), "hoursLogged", saved.getHoursLogged()));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ApiResponse<Void> delete(@PathVariable Long id) {
        TimeEntryEntity entry = timeRepo.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Time entry not found"));
        if (!entry.getUser().getId().equals(accessControl.currentUser().getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You cannot modify another employee's time entries");
        }
        TaskEntity task = entry.getTask();
        task.setActualHours(task.getActualHours().subtract(entry.getHoursLogged()).max(BigDecimal.ZERO));
        taskRepo.save(task);
        timeRepo.delete(entry);
        return ApiResponse.ok("Time entry deleted", null);
    }
}
