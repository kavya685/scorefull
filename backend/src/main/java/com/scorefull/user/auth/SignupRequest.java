package com.scorefull.user.auth;

import com.scorefull.user.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotNull(message = "Name is required.")
        String fullName,

        @NotNull(message = "Email is required.")
        @Email
        String email,

        @Size(min = 8)
        String password,

        @NotNull(message = "Role is required.")
        Role role
) {
}
