package com.scorefull.paper.bookmark;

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
        name = "paper_bookmark",
        uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "paper_id"})
)
public class PaperBookmark {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "paper_id")
    private Paper paper;

    private Instant createdAt = Instant.now();
}
