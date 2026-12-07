package com.scorefull.user;

import com.scorefull.common.ApprovalStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);
    List<User> findByRoleAndStatus(Role role, ApprovalStatus status);
    List<User> findByUniversityIdAndRole(Long universityId, Role role);
    List<User> findByUniversityIdAndRoleAndStatus(Long universityId, Role role, ApprovalStatus status);
}
