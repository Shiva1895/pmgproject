package com.smarttask.common;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "png", "jpg", "jpeg", "webp", "docx", "xlsx", "txt", "md", "zip"
    );
    private static final Set<String> IMAGE_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp");

    private final Path rootDir;
    private final long maxFileSizeBytes;

    public FileStorageService(
            @Value("${app.storage.dir:./uploads}") String storageDir,
            @Value("${app.storage.max-file-size-bytes:10485760}") long maxFileSizeBytes
    ) {
        this.rootDir = Paths.get(storageDir).toAbsolutePath().normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
        try {
            Files.createDirectories(this.rootDir);
        } catch (IOException e) {
            throw new IllegalStateException("Could not initialize upload directory", e);
        }
    }

    public StoredFile store(MultipartFile file, String subFolder, boolean imagesOnly) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file cannot be empty");
        }
        long limit = imagesOnly ? Math.min(maxFileSizeBytes, 2 * 1024 * 1024L) : maxFileSizeBytes;
        if (file.getSize() > limit) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File exceeds maximum allowed size");
        }
        String original = StringUtils.cleanPath(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename());
        int dotIdx = original.lastIndexOf('.');
        String ext = dotIdx >= 0 ? original.substring(dotIdx + 1).toLowerCase() : "";
        Set<String> allowed = imagesOnly ? IMAGE_EXTENSIONS : ALLOWED_EXTENSIONS;
        if (!allowed.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Unsupported file type: ." + ext);
        }
        String storedFilename = UUID.randomUUID() + "." + ext;
        try {
            Path targetDir = rootDir.resolve(subFolder).normalize();
            Files.createDirectories(targetDir);
            Path targetPath = targetDir.resolve(storedFilename).normalize();
            if (!targetPath.startsWith(rootDir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage path");
            }
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);
            return new StoredFile(original, storedFilename, file.getContentType(), file.getSize(), targetPath.toString());
        } catch (IOException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store uploaded file");
        }
    }

    public Resource loadAsResource(String storagePath) {
        try {
            Path filePath = Paths.get(storagePath).toAbsolutePath().normalize();
            if (!filePath.startsWith(rootDir) || !Files.exists(filePath)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
            }
            return new UrlResource(filePath.toUri());
        } catch (MalformedURLException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "File not found");
        }
    }

    public record StoredFile(
            String originalFilename,
            String storedFilename,
            String contentType,
            long sizeBytes,
            String storagePath
    ) {}
}
