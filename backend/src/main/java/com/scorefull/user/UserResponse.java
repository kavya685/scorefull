package com.scorefull.user;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        Role role,
        Boolean approved
) {
}
