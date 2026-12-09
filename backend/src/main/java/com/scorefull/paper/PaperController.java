package com.scorefull.paper;

import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/papers")
@RequiredArgsConstructor
public class PaperController {

    private final PaperService paperService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<PaperResponse> getAll(@RequestParam(required = false) Long subjectId) {
        return paperService.getPapers(subjectId);
    }

    @GetMapping("/{id}")
    public PaperResponse getById(@PathVariable Long id) {
        return paperService.getPaperById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse add(@Valid @RequestBody PaperRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.createPaper(currentUser, request);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PaperResponse createWithFile(
            @RequestPart("paper") @Valid PaperRequest request,
            @RequestPart("file") MultipartFile file) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.createPaperWithFile(currentUser, request, file);
    }

    @PostMapping("/{id}/file")
    public PaperResponse uploadFile(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.uploadFile(currentUser, id, file);
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> downloadFile(@PathVariable Long id) {
        PaperService.DownloadPayload payload = paperService.prepareDownload(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(payload.fileName()).build().toString())
                .body(payload.resource());
    }
}