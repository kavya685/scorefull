package com.scorefull.paper.report;

import com.scorefull.academic.university.University;
import com.scorefull.paper.Paper;

import java.time.Instant;

public record PaperReportResponse(
        Long id,
        Long paperId,
        String paperTitle,
        Long universityId,
        String universityName,
        Long reportedById,
        String reportedByName,
        ReportReason reason,
        String description,
        ReportStatus status,
        Long resolvedById,
        String resolvedByName,
        String resolutionNote,
        Instant createdAt,
        Instant resolvedAt
) {
    public static PaperReportResponse from(PaperReport report) {
        Paper paper = report.getPaper();
        University university = paper.getSubject().getCourse().getUniversity();

        return new PaperReportResponse(
                report.getId(),
                paper.getId(),
                paper.getTitle(),
                university.getId(),
                university.getName(),
                report.getReportedBy().getId(),
                report.getReportedBy().getFullName(),
                report.getReason(),
                report.getDescription(),
                report.getStatus(),
                report.getResolvedBy() != null ? report.getResolvedBy().getId() : null,
                report.getResolvedBy() != null ? report.getResolvedBy().getFullName() : null,
                report.getResolutionNote(),
                report.getCreatedAt(),
                report.getResolvedAt()
        );
    }
}
