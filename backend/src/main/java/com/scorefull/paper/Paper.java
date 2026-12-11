package com.scorefull.paper;

import com.scorefull.academic.subject.Subject;
import com.scorefull.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class Paper {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;

    private int examYear;

    @Enumerated(EnumType.STRING)
    private ExamType examType;

    @Enumerated(EnumType.STRING)
    private Difficulty difficulty;

    private boolean frequentlyAsked;

    private Boolean teacherRecommended = false;

    @Column(length = 500)
    private String teacherNote;

    @ManyToOne(optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by_id")
    private User uploadedBy;

    private String originalFileName;

    private String storedFileName;

    private Long fileSize;

    private String solutionOriginalFileName;

    private String solutionStoredFileName;

    private Long solutionFileSize;

    private Long downloadCount = 0L;

    private Instant createdAt = Instant.now();
}