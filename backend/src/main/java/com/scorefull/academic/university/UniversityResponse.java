package com.scorefull.academic.university;

import com.scorefull.common.ApprovalStatus;

import java.time.Instant;

public record UniversityResponse(
        Long id,
        String name,
        String city,
        String contact,
        ApprovalStatus status,
        Instant createdAt
) {
    public static UniversityResponse from(University university) {
        return new UniversityResponse(
                university.getId(),
                university.getName(),
                university.getCity(),
                university.getContact(),
                university.getStatus(),
                university.getCreatedAt()
        );
    }
}
