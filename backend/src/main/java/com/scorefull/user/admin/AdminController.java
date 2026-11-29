package com.scorefull.user.admin;

import com.scorefull.user.UserResponse;
import com.scorefull.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminController {
    private final UserService userService;

    @GetMapping("/pending-teachers")
    public List<UserResponse> getPendingTeachers() {
        return userService.getPendingTeachers();
    }

    @PutMapping("/{id}/approve")
    public UserResponse approveTeacher(@PathVariable Long id) {
        return userService.approveTeacher(id);
    }
}
