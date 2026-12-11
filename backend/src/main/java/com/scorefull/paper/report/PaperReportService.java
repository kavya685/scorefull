package com.scorefull.paper.report;

import com.scorefull.common.ApprovalStatus;
import com.scorefull.common.PageResponse;
import com.scorefull.paper.Paper;
import com.scorefull.paper.PaperRepository;
import com.scorefull.user.Role;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class PaperReportService {

    private static final int MAX_PAGE_SIZE = 100;

    private final PaperReportRepository paperReportRepository;
    private final PaperRepository paperRepository;

    @Transactional
    public PaperReportResponse createReport(User currentUser, Long paperId, CreateReportRequest request) {
        Paper paper = paperRepository.findById(paperId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
        if (paper.getSubject().getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found");
        }

        if (paperReportRepository.existsByPaperIdAndReportedByIdAndStatus(
                paperId, currentUser.getId(), ReportStatus.OPEN)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You already have an open report for this paper");
        }

        PaperReport report = new PaperReport();
        report.setPaper(paper);
        report.setReportedBy(currentUser);
        report.setReason(request.reason());
        report.setDescription(request.description() != null && !request.description().isBlank()
                ? request.description().trim()
                : null);
        report.setStatus(ReportStatus.OPEN);

        return PaperReportResponse.from(paperReportRepository.save(report));
    }

    @Transactional(readOnly = true)
    public PageResponse<PaperReportResponse> getMyReports(User currentUser, Pageable pageable) {
        Pageable bounded = boundPageable(pageable);
        Page<PaperReportResponse> page = paperReportRepository
                .findByReportedByIdOrderByCreatedAtDesc(currentUser.getId(), bounded)
                .map(PaperReportResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<PaperReportResponse> getReportsForModeration(
            User currentUser,
            ReportStatus status,
            Long universityId,
            Long paperId,
            Pageable pageable) {
        Long scopedUniversityId = resolveModerationUniversityId(currentUser, universityId);

        Specification<PaperReport> spec = (root, query, cb) -> cb.conjunction();
        if (status != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (scopedUniversityId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(
                    root.get("paper").get("subject").get("course").get("university").get("id"),
                    scopedUniversityId));
        }
        if (paperId != null) {
            spec = spec.and((root, query, cb) -> cb.equal(root.get("paper").get("id"), paperId));
        }

        Pageable bounded = boundPageable(pageable);
        Page<PaperReportResponse> page = paperReportRepository.findAll(spec, bounded)
                .map(PaperReportResponse::from);
        return PageResponse.from(page);
    }

    @Transactional
    public PaperReportResponse resolveReport(User currentUser, Long reportId, ResolveReportRequest request) {
        if (request.status() == ReportStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Status must be RESOLVED or DISMISSED");
        }

        PaperReport report = paperReportRepository.findById(reportId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found"));

        Long paperUniversityId = report.getPaper().getSubject().getCourse().getUniversity().getId();
        assertCanModerateUniversity(currentUser, paperUniversityId);

        report.setStatus(request.status());
        report.setResolvedBy(currentUser);
        report.setResolutionNote(request.resolutionNote() != null && !request.resolutionNote().isBlank()
                ? request.resolutionNote().trim()
                : null);
        report.setResolvedAt(Instant.now());

        return PaperReportResponse.from(paperReportRepository.save(report));
    }

    private Long resolveModerationUniversityId(User currentUser, Long requestedUniversityId) {
        if (currentUser.getRole() == Role.ADMIN) {
            return requestedUniversityId;
        }
        if (currentUser.getRole() == Role.UNIVERSITY_ADMIN) {
            if (currentUser.getUniversity() == null) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No university associated with this account");
            }
            Long ownUniversityId = currentUser.getUniversity().getId();
            if (requestedUniversityId != null && !requestedUniversityId.equals(ownUniversityId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "You can only view reports for your university");
            }
            return ownUniversityId;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "Only university admins or platform admins can moderate reports");
    }

    private void assertCanModerateUniversity(User currentUser, Long targetUniversityId) {
        if (currentUser.getRole() == Role.ADMIN) {
            return;
        }
        if (currentUser.getRole() == Role.UNIVERSITY_ADMIN
                && currentUser.getUniversity() != null
                && currentUser.getUniversity().getId().equals(targetUniversityId)) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "You can only moderate reports for your university");
    }

    private Pageable boundPageable(Pageable pageable) {
        return PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                pageable.getSort());
    }
}
