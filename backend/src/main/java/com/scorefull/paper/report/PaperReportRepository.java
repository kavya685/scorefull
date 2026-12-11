package com.scorefull.paper.report;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface PaperReportRepository extends JpaRepository<PaperReport, Long>, JpaSpecificationExecutor<PaperReport> {

    boolean existsByPaperIdAndReportedByIdAndStatus(Long paperId, Long reportedById, ReportStatus status);

    Page<PaperReport> findByReportedByIdOrderByCreatedAtDesc(Long reportedById, Pageable pageable);

    void deleteByPaperId(Long paperId);
}
