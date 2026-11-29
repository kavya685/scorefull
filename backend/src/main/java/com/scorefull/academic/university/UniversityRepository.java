package com.scorefull.academic.university;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UniversityRepository extends JpaRepository<University, Long> {
    List<University> findByApproved(boolean approved);
    boolean existsByNameIgnoreCase(String name);
    boolean existsByEmail(String email);
    University findByEmail(String email);
}