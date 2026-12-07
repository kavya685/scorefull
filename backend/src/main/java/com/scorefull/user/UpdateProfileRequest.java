package com.scorefull.user;

import jakarta.validation.constraints.NotBlank;

public record UpdateProfileRequest(
        @NotBlank(message = "Name is required.")
        String fullName,

        Gender gender,

        Long universityId
) {
}
