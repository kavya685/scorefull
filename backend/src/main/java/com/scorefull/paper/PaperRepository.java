package com.scorefull.paper;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaperRepository extends JpaRepository<Paper, Long>, JpaSpecificationExecutor<Paper> {

    List<Paper> findBySubjectId(Long subjectId);
    boolean existsBySubjectId(Long subjectId);

    @Modifying
    @Query("UPDATE Paper p SET p.downloadCount = COALESCE(p.downloadCount, 0) + 1 WHERE p.id = :id")
    void incrementDownloadCount(@Param("id") Long id);
}