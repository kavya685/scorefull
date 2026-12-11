package com.scorefull.academic.subject;

import com.scorefull.academic.course.Course;
import com.scorefull.academic.course.CourseRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.paper.PaperRepository;
import com.scorefull.poll.PollRepository;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SubjectService {

    private final SubjectRepository subjectRepository;
    private final CourseRepository courseRepository;
    private final PaperRepository paperRepository;
    private final PollRepository pollRepository;
    private final CurrentUserService currentUserService;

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
        Subject subject = findSubject(id);
        if (subject.getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found");
        }
        return SubjectResponse.from(subject);
    }

    public SubjectResponse createSubject(User currentUser, SubjectRequest request) {
        Course course = findApprovedCourseForManagement(currentUser, request.courseId());

        String name = request.name().trim();
        if (subjectRepository.existsByCourseIdAndSemesterAndNameIgnoreCase(
                course.getId(), request.semester(), name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Subject already exists in this course and semester");
        }

        Subject subject = new Subject();
        subject.setName(name);
        subject.setSemester(request.semester());
        subject.setCourse(course);

        return SubjectResponse.from(subjectRepository.save(subject));
    }

    public SubjectResponse updateSubject(User currentUser, Long id, SubjectRequest request) {
        Subject subject = findSubject(id);
        currentUserService.assertCanManageUniversity(currentUser, subject.getCourse().getUniversity().getId());

        Course targetCourse = subject.getCourse().getId().equals(request.courseId())
                ? subject.getCourse()
                : findApprovedCourseForManagement(currentUser, request.courseId());

        String name = request.name().trim();
        if (subjectRepository.existsByCourseIdAndSemesterAndNameIgnoreCaseAndIdNot(
                targetCourse.getId(), request.semester(), name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Subject already exists in this course and semester");
        }

        subject.setName(name);
        subject.setSemester(request.semester());
        subject.setCourse(targetCourse);
        return SubjectResponse.from(subjectRepository.save(subject));
    }

    @Transactional
    public void deleteSubject(User currentUser, Long id) {
        Subject subject = findSubject(id);
        currentUserService.assertCanManageUniversity(currentUser, subject.getCourse().getUniversity().getId());

        if (paperRepository.existsBySubjectId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete subject while question papers exist under it");
        }

        pollRepository.detachSubject(id);
        subjectRepository.delete(subject);
    }

    private Subject findSubject(Long id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found"));
    }

    private Course findApprovedCourseForManagement(User currentUser, Long courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));

        if (course.getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }

        currentUserService.assertCanManageUniversity(currentUser, course.getUniversity().getId());
        return course;
    }
}
