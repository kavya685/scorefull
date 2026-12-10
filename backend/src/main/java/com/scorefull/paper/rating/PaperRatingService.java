package com.scorefull.paper.rating;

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
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PaperRatingService {

    private static final int MAX_PAGE_SIZE = 100;

    private final PaperRatingRepository paperRatingRepository;
    private final PaperRepository paperRepository;

    @Transactional
    public PaperRatingResponse upsertRating(User currentUser, Long paperId, PaperRatingRequest request) {
        if (currentUser.getRole() != Role.STUDENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only students can rate question papers");
        }

        Paper paper = findApprovedPaper(paperId);
        PaperRating rating = paperRatingRepository.findByPaperIdAndUserId(paperId, currentUser.getId())
                .orElseGet(() -> {
                    PaperRating created = new PaperRating();
                    created.setPaper(paper);
                    created.setUser(currentUser);
                    return created;
                });

        rating.setDifficultyScore(request.difficultyScore());
        rating.setMustDo(request.mustDo());
        rating.setReview(request.review() != null && !request.review().isBlank() ? request.review().trim() : null);
        rating.setUpdatedAt(Instant.now());

        return PaperRatingResponse.from(paperRatingRepository.save(rating));
    }

    @Transactional(readOnly = true)
    public PageResponse<PaperRatingResponse> getRatings(Long paperId, Pageable pageable) {
        findApprovedPaper(paperId);
        Pageable bounded = PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                pageable.getSort());
        Page<PaperRatingResponse> page = paperRatingRepository
                .findByPaperIdOrderByUpdatedAtDesc(paperId, bounded)
                .map(PaperRatingResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public PaperRatingSummary getSummary(User currentUser, Long paperId) {
        findApprovedPaper(paperId);

        List<PaperRatingRepository.PaperRatingStatsProjection> statsList =
                paperRatingRepository.findStatsByPaperIds(List.of(paperId));

        long totalRatings = 0L;
        Double averageDifficulty = null;
        long mustDoCount = 0L;
        if (!statsList.isEmpty()) {
            PaperRatingRepository.PaperRatingStatsProjection stats = statsList.getFirst();
            totalRatings = stats.getRatingCount();
            averageDifficulty = stats.getAverageDifficulty() != null
                    ? Math.round(stats.getAverageDifficulty() * 10.0) / 10.0
                    : null;
            mustDoCount = stats.getMustDoCount();
        }

        double mustDoPercentage = totalRatings > 0
                ? Math.round((mustDoCount * 1000.0) / totalRatings) / 10.0
                : 0.0;

        PaperRatingResponse myRating = paperRatingRepository
                .findByPaperIdAndUserId(paperId, currentUser.getId())
                .map(PaperRatingResponse::from)
                .orElse(null);

        return new PaperRatingSummary(
                paperId,
                totalRatings,
                averageDifficulty,
                mustDoCount,
                mustDoPercentage,
                myRating
        );
    }

    @Transactional
    public void deleteMyRating(User currentUser, Long paperId) {
        if (currentUser.getRole() != Role.STUDENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only students can remove their ratings");
        }
        findApprovedPaper(paperId);
        paperRatingRepository.deleteByPaperIdAndUserId(paperId, currentUser.getId());
    }

    private Paper findApprovedPaper(Long paperId) {
        Paper paper = paperRepository.findById(paperId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
        if (paper.getSubject().getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found");
        }
        return paper;
    }
}
