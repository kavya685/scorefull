package com.scorefull.poll;

public record PollOptionResponse(
        Long id,
        String text,
        long voteCount,
        double percentage
) {
}
