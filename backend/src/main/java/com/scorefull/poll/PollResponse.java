package com.scorefull.poll;

import com.scorefull.user.Role;

import java.time.Instant;
import java.util.List;

public record PollResponse(
        Long id,
        String question,
        boolean open,
        boolean closed,
        Instant closesAt,
        Long universityId,
        String universityName,
        Long subjectId,
        String subjectName,
        Long paperId,
        String paperTitle,
        Long createdById,
        String createdByName,
        Role createdByRole,
        long totalVotes,
        Long myVotedOptionId,
        List<PollOptionResponse> options,
        Instant createdAt
) {
}
