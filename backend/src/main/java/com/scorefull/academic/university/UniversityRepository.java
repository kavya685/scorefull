package com.scorefull.academic.university;

import com.scorefull.common.ApprovalStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UniversityRepository extends JpaRepository<University, Long> {
    List<University> findByStatus(ApprovalStatus status);
    boolean existsByNameIgnoreCase(String name);
}