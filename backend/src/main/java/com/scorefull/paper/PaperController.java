package com.scorefull.paper;

import com.scorefull.common.PageResponse;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/papers")
@RequiredArgsConstructor
public class PaperController {

    private final PaperService paperService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public PageResponse<PaperResponse> getAll(
            @RequestParam(required = false) Long universityId,
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Integer examYear,
            @RequestParam(required = false) ExamType examType,
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) Boolean frequentlyAsked,
            @RequestParam(required = false) Boolean teacherRecommended,
            @RequestParam(required = false) Boolean hasSolution,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean allUniversities,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        User currentUser = currentUserService.requireApprovedUser();
        PaperFilter filter = new PaperFilter(
                universityId, courseId, semester, subjectId, examYear,
                examType, difficulty, frequentlyAsked, teacherRecommended, hasSolution, q, allUniversities);
        return paperService.getPapers(currentUser, filter, pageable);
    }

    @GetMapping("/{id}")
    public PaperResponse getById(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.getPaperById(currentUser, id);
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

    @PutMapping("/{id}")
    public PaperResponse update(@PathVariable Long id, @Valid @RequestBody PaperRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.updatePaper(currentUser, id, request);
    }

    @PatchMapping("/{id}/recommendation")
    public PaperResponse updateRecommendation(
            @PathVariable Long id,
            @Valid @RequestBody PaperRecommendationRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.updateRecommendation(currentUser, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        paperService.deletePaper(currentUser, id);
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

    @PostMapping("/{id}/solution")
    public PaperResponse uploadSolution(@PathVariable Long id, @RequestParam("file") MultipartFile file) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.uploadSolution(currentUser, id, file);
    }

    @GetMapping("/{id}/solution")
    public ResponseEntity<Resource> downloadSolution(@PathVariable Long id) {
        PaperService.DownloadPayload payload = paperService.prepareSolutionDownload(id);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(payload.fileName()).build().toString())
                .body(payload.resource());
    }

    @DeleteMapping("/{id}/solution")
    public PaperResponse deleteSolution(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperService.deleteSolution(currentUser, id);
    }
}