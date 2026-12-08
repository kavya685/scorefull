package com.scorefull.academic.subject;

public record SubjectResponse(
        Long id,
        String name,
        int semester,
        Long courseId,
        String courseName,
        Long universityId,
        String universityName
) {
    public static SubjectResponse from(Subject subject) {
        return new SubjectResponse(
                subject.getId(),
                subject.getName(),
                subject.getSemester(),
                subject.getCourse().getId(),
                subject.getCourse().getName(),
                subject.getCourse().getUniversity().getId(),
                subject.getCourse().getUniversity().getName()
        );
    }
}
