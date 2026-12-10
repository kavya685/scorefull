package com.scorefull.poll;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PollRepository extends JpaRepository<Poll, Long>, JpaSpecificationExecutor<Poll> {

    @Modifying
    @Query("UPDATE Poll p SET p.paper = NULL WHERE p.paper.id = :paperId")
    void detachPaper(@Param("paperId") Long paperId);

    @Modifying
    @Query("UPDATE Poll p SET p.subject = NULL WHERE p.subject.id = :subjectId")
    void detachSubject(@Param("subjectId") Long subjectId);
}
