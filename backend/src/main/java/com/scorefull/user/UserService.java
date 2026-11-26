package com.scorefull.user;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import static com.scorefull.user.Role.ADMIN;
import static com.scorefull.user.Role.STUDENT;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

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
}