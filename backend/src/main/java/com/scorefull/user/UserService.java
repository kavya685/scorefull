package com.scorefull.user;

import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.auth.JwtService;
import com.scorefull.user.auth.LoginRequest;
import com.scorefull.user.auth.LoginResponse;
import com.scorefull.user.auth.SignupRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static com.scorefull.user.Role.ADMIN;
import static com.scorefull.user.Role.STUDENT;
import static com.scorefull.user.Role.UNIVERSITY_ADMIN;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserResponse signup(SignupRequest request) {
        if (request.role() == ADMIN || request.role() == UNIVERSITY_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You cannot sign up with role " + request.role());
        }

        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setStatus(request.role() == STUDENT ? ApprovalStatus.APPROVED : ApprovalStatus.PENDING);

        User saved = userRepository.save(user);
        return UserResponse.from(saved);
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if (!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        if (user.getStatus() == ApprovalStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is waiting for approval");
        }
        if (user.getStatus() == ApprovalStatus.REJECTED) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account has been rejected");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, UserResponse.from(user));
    }

    public List<UserResponse> getPendingTeachers() {
        return userRepository.findByRoleAndStatus(Role.TEACHER, ApprovalStatus.PENDING)
                .stream()
                .map(UserResponse::from)
                .toList();
    }

    public UserResponse approveTeacher(Long id) {
        return updateTeacherStatus(id, ApprovalStatus.APPROVED);
    }

    public UserResponse rejectTeacher(Long id) {
        return updateTeacherStatus(id, ApprovalStatus.REJECTED);
    }

    private UserResponse updateTeacherStatus(Long id, ApprovalStatus status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        if (user.getRole() != Role.TEACHER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only teachers can be approved or rejected.");
        }

        user.setStatus(status);
        return UserResponse.from(userRepository.save(user));
    }
}