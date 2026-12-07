package com.scorefull.common;

import com.scorefull.user.CurrentUserService;
import com.scorefull.user.Role;
import com.scorefull.user.User;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class UserStatusFilter extends OncePerRequestFilter {

    private final CurrentUserService currentUserService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof JwtAuthenticationToken) {
            Optional<User> userOpt = currentUserService.findCurrentUser();
            if (userOpt.isEmpty() || !isAccountActive(userOpt.get())) {
                SecurityContextHolder.clearContext();
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"error\":\"Account is not approved or has been revoked\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }

    private boolean isAccountActive(User user) {
        if (user.getStatus() != ApprovalStatus.APPROVED) {
            return false;
        }
        if ((user.getRole() == Role.TEACHER || user.getRole() == Role.UNIVERSITY_ADMIN)
                && (user.getUniversity() == null || user.getUniversity().getStatus() != ApprovalStatus.APPROVED)) {
            return false;
        }
        return true;
    }
}
