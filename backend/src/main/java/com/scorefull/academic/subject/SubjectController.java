package com.scorefull.academic.subject;

import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/subjects")
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectService subjectService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public List<SubjectResponse> getAll(
            @RequestParam(required = false) Long courseId,
            @RequestParam(required = false) Long universityId,
            @RequestParam(required = false) Integer semester,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean allUniversities) {
        User currentUser = currentUserService.requireApprovedUser();
        return subjectService.getSubjects(currentUser, courseId, universityId, semester, q, allUniversities);
    }

    @GetMapping("/{id}")
    public SubjectResponse getById(@PathVariable Long id) {
        return subjectService.getSubjectById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SubjectResponse add(@Valid @RequestBody SubjectRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return subjectService.createSubject(currentUser, request);
    }

    @PutMapping("/{id}")
    public SubjectResponse update(@PathVariable Long id, @Valid @RequestBody SubjectRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return subjectService.updateSubject(currentUser, id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        subjectService.deleteSubject(currentUser, id);
    }
}