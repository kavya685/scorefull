package com.scorefull.paper;

import com.scorefull.academic.course.Course;
import com.scorefull.academic.subject.Subject;
import com.scorefull.academic.university.University;

import java.time.Instant;

public record PaperResponse(
        Long id,
        String title,
        int examYear,
        ExamType examType,
        Difficulty difficulty,
        boolean frequentlyAsked,
        boolean teacherRecommended,
        String teacherNote,
        Long subjectId,
        String subjectName,
        int semester,
        Long courseId,
        String courseName,
        Long universityId,
        String universityName,
        Long uploadedById,
        String uploadedByName,
        String originalFileName,
        Long fileSize,
        boolean hasFile,
        String solutionOriginalFileName,
        Long solutionFileSize,
        boolean hasSolution,
        long downloadCount,
        long ratingCount,
        Double averageDifficulty,
        long mustDoCount,
        boolean bookmarked,
        Instant createdAt
) {
    public static PaperResponse from(Paper paper) {
        return from(paper, 0L, null, 0L, false);
    }

    public static PaperResponse from(
            Paper paper,
            long ratingCount,
            Double averageDifficulty,
            long mustDoCount,
            boolean bookmarked) {
        Subject subject = paper.getSubject();
        Course course = subject.getCourse();
        University university = course.getUniversity();

        return new PaperResponse(
                paper.getId(),
                paper.getTitle(),
                paper.getExamYear(),
                paper.getExamType(),
                paper.getDifficulty(),
                paper.isFrequentlyAsked(),
                Boolean.TRUE.equals(paper.getTeacherRecommended()),
                paper.getTeacherNote(),
                subject.getId(),
                subject.getName(),
                subject.getSemester(),
                course.getId(),
                course.getName(),
                university.getId(),
                university.getName(),
                paper.getUploadedBy() != null ? paper.getUploadedBy().getId() : null,
                paper.getUploadedBy() != null ? paper.getUploadedBy().getFullName() : null,
                paper.getOriginalFileName(),
                paper.getFileSize(),
                paper.getStoredFileName() != null,
                paper.getSolutionOriginalFileName(),
                paper.getSolutionFileSize(),
                paper.getSolutionStoredFileName() != null,
                paper.getDownloadCount() != null ? paper.getDownloadCount() : 0L,
                ratingCount,
                averageDifficulty,
                mustDoCount,
                bookmarked,
                paper.getCreatedAt()
        );
    }
}
