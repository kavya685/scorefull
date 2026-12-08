package com.scorefull.academic.course;

public record CourseResponse(
        Long id,
        String name,
        Long universityId,
        String universityName
) {
    public static CourseResponse from(Course course) {
        return new CourseResponse(
                course.getId(),
                course.getName(),
                course.getUniversity().getId(),
                course.getUniversity().getName()
        );
    }
}
