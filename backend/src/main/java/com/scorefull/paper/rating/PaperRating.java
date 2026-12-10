package com.scorefull.paper.rating;

import com.scorefull.paper.Paper;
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
@Table(
        name = "paper_rating",
        uniqueConstraints = @UniqueConstraint(columnNames = {"paper_id", "user_id"})
)
public class PaperRating {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "paper_id")
    private Paper paper;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private int difficultyScore;

    @Column(nullable = false)
    private boolean mustDo;

    @Column(length = 500)
    private String review;

    private Instant createdAt = Instant.now();

    private Instant updatedAt = Instant.now();
}
