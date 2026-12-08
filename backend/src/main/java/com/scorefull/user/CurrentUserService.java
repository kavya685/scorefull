package com.scorefull.user;

import com.scorefull.common.ApprovalStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

@Component
@RequiredArgsConstructor
public class CurrentUserService {

    private final UserRepository userRepository;

    public Optional<User> findCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (!(auth instanceof JwtAuthenticationToken jwtAuth)) {
            return Optional.empty();
        }
        Jwt jwt = jwtAuth.getToken();
        Number userId = jwt.getClaim("userId");
        if (userId != null) {
            return userRepository.findById(userId.longValue());
        }
        String email = jwt.getSubject();
        return email != null ? userRepository.findByEmail(email) : Optional.empty();
    }

    public User requireApprovedUser() {
        User user = findCurrentUser()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required"));

        if (user.getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is not active");
        }
        return user;
    }

    public void assertCanManageUniversity(User user, Long targetUniversityId) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() != Role.TEACHER && user.getRole() != Role.UNIVERSITY_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only teachers or admins can perform this action");
        }
        if (user.getUniversity() == null || !user.getUniversity().getId().equals(targetUniversityId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only manage resources belonging to your university");
        }
    }

    public Long resolveManagedUniversityId(User user, Long requestedUniversityId) {
        if (user.getRole() == Role.ADMIN) {
            if (requestedUniversityId == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is required");
            }
            return requestedUniversityId;
        }
        if (user.getRole() != Role.TEACHER && user.getRole() != Role.UNIVERSITY_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Only teachers or admins can perform this action");
        }
        if (user.getUniversity() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No university associated with this account");
        }
        if (requestedUniversityId != null && !requestedUniversityId.equals(user.getUniversity().getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only manage resources belonging to your university");
        }
        return user.getUniversity().getId();
    }
}
