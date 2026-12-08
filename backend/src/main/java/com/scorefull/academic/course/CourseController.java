package com.scorefull.academic.course;

import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<CourseResponse> getAll(
            @RequestParam(required = false) Long universityId,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean allUniversities) {
        User currentUser = currentUserService.requireApprovedUser();
        return courseService.getCourses(currentUser, universityId, q, allUniversities);
    }

    @GetMapping("/{id}")
    public CourseResponse getById(@PathVariable Long id) {
        return courseService.getCourseById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CourseResponse add(@Valid @RequestBody CourseRequest request) {
        return courseService.createCourse(request);
    }
}