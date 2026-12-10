package com.scorefull.paper.rating;

public record PaperRatingSummary(
        Long paperId,
        long totalRatings,
        Double averageDifficulty,
        long mustDoCount,
        double mustDoPercentage,
        PaperRatingResponse myRating
) {
}
