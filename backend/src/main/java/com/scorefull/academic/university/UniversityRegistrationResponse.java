package com.scorefull.academic.university;

import com.scorefull.common.ApprovalStatus;

public record UniversityRegistrationResponse(
        Long id,
        String name,
        ApprovalStatus status,
        String message
) {
}
