package com.scorefull.user;

import com.scorefull.common.ApprovalStatus;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        Role role,
        Gender gender,
        ApprovalStatus status,
        Long universityId,
        String universityName
) {
    public static UserResponse from(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getGender(),
                user.getStatus(),
                user.getUniversity() != null ? user.getUniversity().getId() : null,
                user.getUniversity() != null ? user.getUniversity().getName() : null
        );
    }
}
