package com.scorefull.user.admin;

import com.scorefull.academic.university.UniversityResponse;
import com.scorefull.academic.university.UniversityService;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.UserResponse;
import com.scorefull.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final UserService userService;
    private final UniversityService universityService;

    @GetMapping("/universities")
    public List<UniversityResponse> getUniversities(@RequestParam(required = false) ApprovalStatus status) {
        return universityService.getUniversitiesByStatus(status);
    }

    @PutMapping("/universities/{id}/approve")
    public UniversityResponse approveUniversity(@PathVariable Long id) {
        return universityService.approveUniversity(id);
    }

    @PutMapping("/universities/{id}/reject")
    public UniversityResponse rejectUniversity(@PathVariable Long id) {
        return universityService.rejectUniversity(id);
    }

    @GetMapping("/users/pending-teachers")
    public List<UserResponse> getPendingTeachers() {
        return userService.getPendingTeachers();
    }

    @PutMapping("/users/{id}/approve")
    public UserResponse approveTeacher(@PathVariable Long id) {
        return userService.approveTeacher(id);
    }

    @PutMapping("/users/{id}/reject")
    public UserResponse rejectTeacher(@PathVariable Long id) {
        return userService.rejectTeacher(id);
    }
}
