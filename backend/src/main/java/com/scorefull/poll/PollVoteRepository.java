package com.scorefull.poll;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PollVoteRepository extends JpaRepository<PollVote, Long> {

    interface OptionVoteCountProjection {
        Long getOptionId();
        long getVoteCount();
    }

    interface UserPollVoteProjection {
        Long getPollId();
        Long getOptionId();
    }

    Optional<PollVote> findByPollIdAndUserId(Long pollId, Long userId);

    void deleteByPollId(Long pollId);

    @Query("""
            SELECT v.option.id AS optionId, COUNT(v) AS voteCount
            FROM PollVote v
            WHERE v.poll.id IN :pollIds
            GROUP BY v.option.id
            """)
    List<OptionVoteCountProjection> countVotesByOptionForPolls(@Param("pollIds") Collection<Long> pollIds);

    @Query("""
            SELECT v.poll.id AS pollId, v.option.id AS optionId
            FROM PollVote v
            WHERE v.user.id = :userId AND v.poll.id IN :pollIds
            """)
    List<UserPollVoteProjection> findUserVotesForPolls(
            @Param("userId") Long userId,
            @Param("pollIds") Collection<Long> pollIds);
}
