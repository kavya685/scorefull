package com.scorefull.poll;

import jakarta.validation.constraints.NotNull;

public record VoteRequest(
        @NotNull(message = "Option is required")
        Long optionId
) {
}
