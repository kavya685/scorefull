package com.scorefull.user;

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

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public UserResponse signup(SignupRequest request) {
        if (request.role() == ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot sign up as admin");
        }

        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }

        User user = new User();
        user.setFullName(request.fullName());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setApproved(request.role() == STUDENT);

        User saved = userRepository.save(user);
        return new UserResponse(saved.getId(), saved.getFullName(),
                saved.getEmail(), saved.getRole(), saved.isApproved());
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        if(!passwordEncoder.matches(request.password(), user.getPassword())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        if(!user.isApproved()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is waiting for admin approval");
        }

        String token = jwtService.generateToken(user);
        UserResponse response = new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.isApproved());
        return new LoginResponse(token, response);
    }

    public List<UserResponse> getPendingTeachers() {
        return userRepository.findByRoleAndApproved(Role.TEACHER, false)
                .stream()
                .map(this::toResponse)
                .toList();
    }

    public UserResponse approveTeacher(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        if(user.getRole() != Role.TEACHER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only teachers need approval.");
        }

        user.setApproved(true);
        userRepository.save(user);
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.isApproved());
    }

    private UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole(), user.isApproved());
    }
}