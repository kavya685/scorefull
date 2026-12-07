package com.scorefull.user.admin;

import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import com.scorefull.user.UserResponse;
import com.scorefull.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/university-admin")
@RequiredArgsConstructor
public class UniversityAdminController {

    private final CurrentUserService currentUserService;
    private final UserService userService;

    @GetMapping("/teachers")
    public List<UserResponse> getTeachers(@RequestParam(required = false) ApprovalStatus status) {
        User universityAdmin = currentUserService.requireApprovedUser();
        return userService.getTeachersForUniversity(universityAdmin, status);
    }

    @PutMapping("/teachers/{id}/approve")
    public UserResponse approveTeacher(@PathVariable Long id) {
        User universityAdmin = currentUserService.requireApprovedUser();
        return userService.approveTeacherForUniversity(universityAdmin, id);
    }

    @PutMapping("/teachers/{id}/reject")
    public UserResponse rejectTeacher(@PathVariable Long id) {
        User universityAdmin = currentUserService.requireApprovedUser();
        return userService.rejectTeacherForUniversity(universityAdmin, id);
    }
}
