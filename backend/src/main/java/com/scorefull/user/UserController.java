package com.scorefull.user;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final CurrentUserService currentUserService;
    private final UserService userService;

    @GetMapping("/me")
    public UserResponse getProfile() {
        return UserResponse.from(currentUserService.requireApprovedUser());
    }

    @PutMapping("/me/profile")
    public UserResponse updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return userService.updateProfile(currentUser, request);
    }

    @PutMapping("/me/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        userService.changePassword(currentUser, request);
    }
}
