package com.scorefull.academic.course;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface CourseRepository extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {
    boolean existsByUniversityIdAndNameIgnoreCase(Long universityId, String name);
    boolean existsByUniversityIdAndNameIgnoreCaseAndIdNot(Long universityId, String name, Long id);
}