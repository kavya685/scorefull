package com.scorefull.academic.subject;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SubjectRepository extends JpaRepository<Subject, Long>, JpaSpecificationExecutor<Subject> {
    boolean existsByCourseIdAndSemesterAndNameIgnoreCase(Long courseId, int semester, String name);
    boolean existsByCourseIdAndSemesterAndNameIgnoreCaseAndIdNot(Long courseId, int semester, String name, Long id);
    boolean existsByCourseId(Long courseId);
}