package com.scorefull.paper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final Path uploadDir;

    public FileStorageService(@Value("${scorefull.upload-dir}") String dir) throws IOException {
        this.uploadDir = Path.of(dir).toAbsolutePath().normalize();
        Files.createDirectories(uploadDir);
    }

    public String savePdf(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
        }

        String contentType = file.getContentType();
        if (contentType != null
                && !"application/pdf".equalsIgnoreCase(contentType)
                && !"application/octet-stream".equalsIgnoreCase(contentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only PDF files are allowed");
        }

        String storedName = UUID.randomUUID() + ".pdf";
        Path targetPath = resolveSafePath(storedName);

        try (BufferedInputStream in = new BufferedInputStream(file.getInputStream())) {
            in.mark(PDF_MAGIC.length);
            byte[] header = in.readNBytes(PDF_MAGIC.length);
            if (!java.util.Arrays.equals(header, PDF_MAGIC)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is not a valid PDF");
            }
            in.reset();
            Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not save the file");
        }

        return storedName;
    }

    public Resource load(String storedName) {
        try {
            Path path = resolveSafePath(storedName);
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found");
            }
            return resource;
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Could not read the file");
        }
    }

    public void deleteIfExists(String storedName) {
        if (storedName == null || storedName.isBlank()) {
            return;
        }
        try {
            Files.deleteIfExists(resolveSafePath(storedName));
        } catch (IOException ignored) {
            // Best-effort cleanup so DB operations are not blocked by stale files
        }
    }

    public String sanitizeFilename(String originalFilename) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "paper.pdf";
        }
        String baseName = Path.of(originalFilename).getFileName().toString()
                .replaceAll("[\\r\\n\"\\\\]", "_")
                .trim();
        if (baseName.isEmpty()) {
            return "paper.pdf";
        }
        return baseName.toLowerCase().endsWith(".pdf") ? baseName : baseName + ".pdf";
    }

    private Path resolveSafePath(String storedName) {
        if (storedName == null || storedName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }
        Path resolved = uploadDir.resolve(storedName).normalize();
        if (!resolved.startsWith(uploadDir)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid file path");
        }
        return resolved;
    }
}