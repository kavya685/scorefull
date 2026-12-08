package com.scorefull.academic.subject;

import com.scorefull.academic.course.Course;
import com.scorefull.academic.course.CourseRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SubjectService {

    private final SubjectRepository subjectRepository;
    private final CourseRepository courseRepository;

    public List<SubjectResponse> getSubjects(
            User currentUser,
            Long courseId,
            Long universityId,
            Integer semester,
            String q,
            boolean allUniversities) {
        if (semester != null && (semester < 1 || semester > 8)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Semester must be between 1 and 8");
        }

        Long effectiveUniversityId = (courseId == null && universityId == null && !allUniversities
                && currentUser.getUniversity() != null)
                ? currentUser.getUniversity().getId()
                : universityId;

        Specification<Subject> spec = (root, query, cb) ->
                cb.equal(root.get("course").get("university").get("status"), ApprovalStatus.APPROVED);

        if (courseId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("course").get("id"), courseId));
        }

        if (effectiveUniversityId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("course").get("university").get("id"), effectiveUniversityId));
        }

        if (semester != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("semester"), semester));
        }

        if (q != null && !q.isBlank()) {
            String pattern = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) ->
                    cb.like(cb.lower(root.get("name")), pattern));
        }

        return subjectRepository.findAll(spec, Sort.by(Sort.Order.asc("semester"), Sort.Order.asc("name")))
                .stream()
                .map(SubjectResponse::from)
                .toList();
    }

    public SubjectResponse getSubjectById(Long id) {
        Subject subject = subjectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found"));
        return SubjectResponse.from(subject);
    }

    public SubjectResponse createSubject(SubjectRequest request) {
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

        if (course.getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }

        Subject subject = new Subject();
        subject.setName(request.name().trim());
        subject.setSemester(request.semester());
        subject.setCourse(course);

        return SubjectResponse.from(subjectRepository.save(subject));
    }
}
