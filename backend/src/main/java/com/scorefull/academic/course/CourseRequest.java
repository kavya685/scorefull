package com.scorefull.academic.course;

import jakarta.validation.constraints.NotBlank;

public record CourseRequest(

        @NotBlank(message = "Course name is required")
        String name,

        Long universityId) {
}