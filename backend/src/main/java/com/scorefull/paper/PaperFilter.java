package com.scorefull.paper;

public record PaperFilter(
        Long universityId,
        Long courseId,
        Integer semester,
        Long subjectId,
        Integer examYear,
        ExamType examType,
        Difficulty difficulty,
        Boolean frequentlyAsked,
        Boolean teacherRecommended,
        Boolean hasSolution,
        String q,
        boolean allUniversities
) {
}
