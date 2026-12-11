package com.scorefull.paper.report;

import com.scorefull.common.PageResponse;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class PaperReportController {

    private final PaperReportService paperReportService;
    private final CurrentUserService currentUserService;

    @PostMapping("/api/papers/{paperId}/reports")
    @ResponseStatus(HttpStatus.CREATED)
    public PaperReportResponse reportPaper(
            @PathVariable Long paperId,
            @Valid @RequestBody CreateReportRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperReportService.createReport(currentUser, paperId, request);
    }

    @GetMapping("/api/reports/me")
    public PageResponse<PaperReportResponse> myReports(@PageableDefault(size = 20) Pageable pageable) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperReportService.getMyReports(currentUser, pageable);
    }

    @GetMapping("/api/reports")
    public PageResponse<PaperReportResponse> listForModeration(
            @RequestParam(required = false) ReportStatus status,
            @RequestParam(required = false) Long universityId,
            @RequestParam(required = false) Long paperId,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperReportService.getReportsForModeration(currentUser, status, universityId, paperId, pageable);
    }

    @PatchMapping("/api/reports/{id}")
    public PaperReportResponse resolve(
            @PathVariable Long id,
            @Valid @RequestBody ResolveReportRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperReportService.resolveReport(currentUser, id, request);
    }
}
