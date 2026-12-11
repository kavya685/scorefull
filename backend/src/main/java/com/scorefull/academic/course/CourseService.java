package com.scorefull.academic.course;

import com.scorefull.academic.subject.SubjectRepository;
import com.scorefull.academic.university.University;
import com.scorefull.academic.university.UniversityRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.CurrentUserService;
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
public class CourseService {

    private final CourseRepository courseRepository;
    private final UniversityRepository universityRepository;
    private final SubjectRepository subjectRepository;
    private final CurrentUserService currentUserService;

    public List<CourseResponse> getCourses(User currentUser, Long universityId, String q, boolean allUniversities) {
        Long effectiveUniversityId = allUniversities
                ? null
                : (universityId != null
                        ? universityId
                        : (currentUser.getUniversity() != null ? currentUser.getUniversity().getId() : null));

        Specification<Course> spec = (root, query, cb) ->
                cb.equal(root.get("university").get("status"), ApprovalStatus.APPROVED);

        if (effectiveUniversityId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("university").get("id"), effectiveUniversityId));
        }

        if (q != null && !q.isBlank()) {
            String pattern = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) ->
                    cb.like(cb.lower(root.get("name")), pattern));
        }

        return courseRepository.findAll(spec, Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(CourseResponse::from)
                .toList();
    }

    public CourseResponse getCourseById(Long id) {
        Course course = findCourse(id);
        if (course.getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found");
        }
        return CourseResponse.from(course);
    }

    public CourseResponse createCourse(User currentUser, CourseRequest request) {
        Long targetUniversityId = currentUserService.resolveManagedUniversityId(currentUser, request.universityId());
        University university = universityRepository.findById(targetUniversityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found"));

        if (university.getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }

        String name = request.name().trim();
        if (courseRepository.existsByUniversityIdAndNameIgnoreCase(targetUniversityId, name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Course already exists in this university");
        }

        Course course = new Course();
        course.setName(name);
        course.setUniversity(university);

        return CourseResponse.from(courseRepository.save(course));
    }

    public CourseResponse updateCourse(User currentUser, Long id, CourseRequest request) {
        Course course = findCourse(id);
        Long universityId = course.getUniversity().getId();
        currentUserService.assertCanManageUniversity(currentUser, universityId);

        if (request.universityId() != null && !request.universityId().equals(universityId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Course cannot be moved to another university");
        }

        String name = request.name().trim();
        if (courseRepository.existsByUniversityIdAndNameIgnoreCaseAndIdNot(universityId, name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Course already exists in this university");
        }

        course.setName(name);
        return CourseResponse.from(courseRepository.save(course));
    }

    public void deleteCourse(User currentUser, Long id) {
        Course course = findCourse(id);
        currentUserService.assertCanManageUniversity(currentUser, course.getUniversity().getId());

        if (subjectRepository.existsByCourseId(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot delete course while subjects exist under it");
        }

        courseRepository.delete(course);
    }

    private Course findCourse(Long id) {
        return courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found"));
    }
}
