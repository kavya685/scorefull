package com.scorefull.academic.university;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.aspectj.weaver.ast.Not;

public record UniversityRegistrationRequest(
        @NotBlank
        String name,

        @NotBlank
        String city,

        @NotBlank
        int contact,

        @NotBlank
        @Email
        String email,

        @NotBlank
        @Size(min = 8)
        String password
) {
}
