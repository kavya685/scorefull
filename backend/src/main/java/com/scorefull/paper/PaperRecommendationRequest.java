package com.scorefull.paper;

import jakarta.validation.constraints.Size;

public record PaperRecommendationRequest(
        boolean teacherRecommended,

        @Size(max = 500, message = "Teacher note must be 500 characters or fewer")
        String teacherNote
) {
}
