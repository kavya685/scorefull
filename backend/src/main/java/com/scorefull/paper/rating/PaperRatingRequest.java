package com.scorefull.paper.rating;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

public record PaperRatingRequest(
        @Min(value = 1, message = "Difficulty score must be between 1 and 5")
        @Max(value = 5, message = "Difficulty score must be between 1 and 5")
        int difficultyScore,

        boolean mustDo,

        @Size(max = 500, message = "Review must be 500 characters or fewer")
        String review
) {
}
