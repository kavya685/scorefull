package com.scorefull.user;

import com.scorefull.academic.university.University;
import com.scorefull.academic.university.UniversityRepository;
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
import static com.scorefull.user.Role.TEACHER;
import static com.scorefull.user.Role.UNIVERSITY_ADMIN;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final UniversityRepository universityRepository;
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

        University university = null;
        if (request.role() == TEACHER) {
            if (request.universityId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "University is required for teacher registration");
            }
            university = findApprovedUniversity(request.universityId());
        } else if (request.universityId() != null) {
            university = findApprovedUniversity(request.universityId());
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setGender(request.gender());
        user.setUniversity(university);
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
        if ((user.getRole() == TEACHER || user.getRole() == UNIVERSITY_ADMIN)
                && (user.getUniversity() == null || user.getUniversity().getStatus() != ApprovalStatus.APPROVED)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your university is not currently approved");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, UserResponse.from(user));
    }

    public UserResponse updateProfile(User currentUser, UpdateProfileRequest request) {
        currentUser.setFullName(request.fullName().trim());
        if (request.gender() != null) {
            currentUser.setGender(request.gender());
        }

        if (request.universityId() != null) {
            Long currentUniversityId = currentUser.getUniversity() != null ? currentUser.getUniversity().getId() : null;
            if (currentUser.getRole() != STUDENT && !request.universityId().equals(currentUniversityId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Only students can switch universities from their profile");
            }
            if (currentUser.getRole() == STUDENT) {
                currentUser.setUniversity(findApprovedUniversity(request.universityId()));
            }
        }

        return UserResponse.from(userRepository.save(currentUser));
    }

    public void changePassword(User currentUser, ChangePasswordRequest request) {
        if (!passwordEncoder.matches(request.currentPassword(), currentUser.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        if (passwordEncoder.matches(request.newPassword(), currentUser.getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "New password must be different from your current password");
        }
        currentUser.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(currentUser);
    }

    public List<UserResponse> getPendingTeachers() {
        return userRepository.findByRoleAndStatus(TEACHER, ApprovalStatus.PENDING)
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

    public List<UserResponse> getTeachersForUniversity(User universityAdmin, ApprovalStatus status) {
        Long universityId = requireAdminUniversityId(universityAdmin);
        List<User> teachers = status != null
                ? userRepository.findByUniversityIdAndRoleAndStatus(universityId, TEACHER, status)
                : userRepository.findByUniversityIdAndRole(universityId, TEACHER);
        return teachers.stream()
                .map(UserResponse::from)
                .toList();
    }

    public UserResponse approveTeacherForUniversity(User universityAdmin, Long teacherId) {
        return updateTeacherStatusForUniversity(universityAdmin, teacherId, ApprovalStatus.APPROVED);
    }

    public UserResponse rejectTeacherForUniversity(User universityAdmin, Long teacherId) {
        return updateTeacherStatusForUniversity(universityAdmin, teacherId, ApprovalStatus.REJECTED);
    }

    private UserResponse updateTeacherStatusForUniversity(User universityAdmin, Long teacherId, ApprovalStatus status) {
        Long universityId = requireAdminUniversityId(universityAdmin);
        User teacher = userRepository.findById(teacherId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Teacher not found."));

        if (teacher.getRole() != TEACHER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only teachers can be approved or rejected.");
        }
        if (teacher.getUniversity() == null || !teacher.getUniversity().getId().equals(universityId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only manage teachers belonging to your university.");
        }

        teacher.setStatus(status);
        return UserResponse.from(userRepository.save(teacher));
    }

    private UserResponse updateTeacherStatus(Long id, ApprovalStatus status) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found."));

        if (user.getRole() != TEACHER) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only teachers can be approved or rejected.");
        }

        user.setStatus(status);
        return UserResponse.from(userRepository.save(user));
    }

    private Long requireAdminUniversityId(User universityAdmin) {
        if (universityAdmin.getUniversity() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No university associated with this account");
        }
        return universityAdmin.getUniversity().getId();
    }

    private University findApprovedUniversity(Long universityId) {
        University university = universityRepository.findById(universityId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found"));
        if (university.getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }
        return university;
    }
}