package com.scorefull.poll;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record CreatePollRequest(
        @NotBlank(message = "Question is required")
        @Size(max = 300, message = "Question must be 300 characters or fewer")
        String question,

        @NotNull(message = "Options are required")
        @Size(min = 2, max = 6, message = "A poll must have between 2 and 6 options")
        List<@NotBlank(message = "Option text cannot be blank") @Size(max = 150, message = "Option must be 150 characters or fewer") String> options,

        Long universityId,

        Long subjectId,

        Long paperId,

        Instant closesAt
) {
}
