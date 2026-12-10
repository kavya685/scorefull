package com.scorefull.paper.rating;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaperRatingRepository extends JpaRepository<PaperRating, Long> {

    interface PaperRatingStatsProjection {
        Long getPaperId();
        long getRatingCount();
        Double getAverageDifficulty();
        long getMustDoCount();
    }

    Optional<PaperRating> findByPaperIdAndUserId(Long paperId, Long userId);

    Page<PaperRating> findByPaperIdOrderByUpdatedAtDesc(Long paperId, Pageable pageable);

    void deleteByPaperIdAndUserId(Long paperId, Long userId);

    void deleteByPaperId(Long paperId);

    @Query("""
            SELECT r.paper.id AS paperId,
                   COUNT(r) AS ratingCount,
                   AVG(r.difficultyScore) AS averageDifficulty,
                   SUM(CASE WHEN r.mustDo = true THEN 1 ELSE 0 END) AS mustDoCount
            FROM PaperRating r
            WHERE r.paper.id IN :paperIds
            GROUP BY r.paper.id
            """)
    List<PaperRatingStatsProjection> findStatsByPaperIds(@Param("paperIds") Collection<Long> paperIds);
}
