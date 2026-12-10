package com.scorefull.paper.rating;

import java.time.Instant;

public record PaperRatingResponse(
        Long id,
        Long paperId,
        Long userId,
        String userName,
        int difficultyScore,
        boolean mustDo,
        String review,
        Instant createdAt,
        Instant updatedAt
) {
    public static PaperRatingResponse from(PaperRating rating) {
        return new PaperRatingResponse(
                rating.getId(),
                rating.getPaper().getId(),
                rating.getUser().getId(),
                rating.getUser().getFullName(),
                rating.getDifficultyScore(),
                rating.isMustDo(),
                rating.getReview(),
                rating.getCreatedAt(),
                rating.getUpdatedAt()
        );
    }
}
