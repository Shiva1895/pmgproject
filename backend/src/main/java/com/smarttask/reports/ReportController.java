package com.smarttask.reports;

import com.lowagie.text.Document;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Paragraph;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.smarttask.common.ApiException;
import com.smarttask.projects.ProjectEntity;
import com.smarttask.projects.ProjectRepository;
import com.smarttask.security.AccessControlService;
import com.smarttask.security.UserPrincipal;
import com.smarttask.tasks.TaskEntity;
import com.smarttask.tasks.TaskRepository;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.ByteArrayOutputStream;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {
    private final ProjectRepository projectRepo;
    private final TaskRepository taskRepo;
    private final AccessControlService accessControl;

    public ReportController(ProjectRepository projectRepo, TaskRepository taskRepo, AccessControlService accessControl) {
        this.projectRepo = projectRepo;
        this.taskRepo = taskRepo;
        this.accessControl = accessControl;
    }

    @GetMapping("/projects/{projectId}/pdf")
    public ResponseEntity<byte[]> projectPdf(@PathVariable Long projectId) {
        ProjectEntity project = projectRepo.findById(projectId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Project not found"));
        accessControl.requireProjectAccess(accessControl.currentUser(), project);
        List<TaskEntity> tasks = taskRepo.findByProjectId(projectId);

        byte[] pdfBytes = buildPdf("Project Report: " + project.getName() + " (" + project.getProjectKey() + ")",
                "Status: " + project.getStatus() + " | Progress: " + project.getProgressPercentage() + "%", tasks);

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"project-" + projectId + "-report.pdf\"")
                .body(pdfBytes);
    }

    @GetMapping("/organization/monthly/pdf")
    @PreAuthorize("hasRole('CEO')")
    public ResponseEntity<byte[]> orgMonthlyPdf() {
        List<TaskEntity> tasks = taskRepo.findAll();
        byte[] pdfBytes = buildPdf("Organization Monthly Performance Report",
                "Total Projects: " + projectRepo.count() + " | Total Tasks: " + tasks.size(), tasks);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"organization-monthly-report.pdf\"")
                .body(pdfBytes);
    }

    @GetMapping("/tasks/csv")
    public ResponseEntity<byte[]> tasksCsv() {
        UserPrincipal current = accessControl.currentUser();
        List<TaskEntity> tasks = accessControl.isCeo(current)
                ? taskRepo.findAll()
                : taskRepo.findAll().stream().filter(t -> accessControl.canAccessProject(current, t.getProject())).toList();

        try {
            StringWriter sw = new StringWriter();
            try (CSVPrinter printer = new CSVPrinter(sw, CSVFormat.DEFAULT.builder()
                    .setHeader("TaskKey", "Title", "Project", "Status", "Priority", "Progress%", "EstimatedHours", "ActualHours", "Overdue")
                    .build())) {
                for (TaskEntity t : tasks) {
                    printer.printRecord(
                            t.getTaskKey(), t.getTitle(), t.getProject().getName(),
                            t.getStatus().name(), t.getPriority().name(), t.getProgressPercentage(),
                            t.getEstimatedHours(), t.getActualHours(), t.isOverdue()
                    );
                }
            }
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType("text/csv"))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"smarttask-tasks-report.csv\"")
                    .body(sw.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to generate CSV report");
        }
    }

    private byte[] buildPdf(String title, String subtitle, List<TaskEntity> tasks) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document();
            PdfWriter.getInstance(doc, out);
            doc.open();
            doc.add(new Paragraph(title, FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16)));
            doc.add(new Paragraph(subtitle + "\n\n", FontFactory.getFont(FontFactory.HELVETICA, 11)));

            PdfPTable table = new PdfPTable(5);
            table.setWidthPercentage(100);
            table.addCell("Key");
            table.addCell("Title");
            table.addCell("Status");
            table.addCell("Priority");
            table.addCell("Progress");
            for (TaskEntity t : tasks) {
                table.addCell(t.getTaskKey());
                table.addCell(t.getTitle());
                table.addCell(t.getStatus().name());
                table.addCell(t.getPriority().name());
                table.addCell(t.getProgressPercentage() + "%");
            }
            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to generate PDF report");
        }
    }
}
