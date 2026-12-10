package com.scorefull.paper.bookmark;

import com.scorefull.common.ApprovalStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;
import java.util.Set;

public interface PaperBookmarkRepository extends JpaRepository<PaperBookmark, Long> {

    Optional<PaperBookmark> findByUserIdAndPaperId(Long userId, Long paperId);

    void deleteByUserIdAndPaperId(Long userId, Long paperId);

    void deleteByPaperId(Long paperId);

    Page<PaperBookmark> findByUserIdAndPaperSubjectCourseUniversityStatusOrderByCreatedAtDesc(
            Long userId, ApprovalStatus status, Pageable pageable);

    @Query("SELECT b.paper.id FROM PaperBookmark b WHERE b.user.id = :userId AND b.paper.id IN :paperIds")
    Set<Long> findBookmarkedPaperIds(@Param("userId") Long userId, @Param("paperIds") Collection<Long> paperIds);
}
