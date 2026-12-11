package com.scorefull.poll;

import com.scorefull.academic.subject.Subject;
import com.scorefull.academic.subject.SubjectRepository;
import com.scorefull.academic.university.University;
import com.scorefull.academic.university.UniversityRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.common.PageResponse;
import com.scorefull.paper.Paper;
import com.scorefull.paper.PaperRepository;
import com.scorefull.user.Role;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PollService {

    private static final int MAX_PAGE_SIZE = 100;

    private final PollRepository pollRepository;
    private final PollVoteRepository pollVoteRepository;
    private final UniversityRepository universityRepository;
    private final SubjectRepository subjectRepository;
    private final PaperRepository paperRepository;

    @Transactional
    public PollResponse createPoll(User currentUser, CreatePollRequest request) {
        if (request.closesAt() != null && !request.closesAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poll closing time must be in the future");
        }

        List<String> cleanedOptions = cleanAndValidateOptions(request.options());
        ScopeResolution scope = resolveScope(currentUser, request);

        Poll poll = new Poll();
        poll.setQuestion(request.question().trim());
        poll.setCreatedBy(currentUser);
        poll.setUniversity(scope.university());
        poll.setSubject(scope.subject());
        poll.setPaper(scope.paper());
        poll.setClosesAt(request.closesAt());

        for (int i = 0; i < cleanedOptions.size(); i++) {
            PollOption option = new PollOption();
            option.setPoll(poll);
            option.setOptionText(cleanedOptions.get(i));
            option.setDisplayOrder(i);
            poll.getOptions().add(option);
        }

        Poll saved = pollRepository.save(poll);
        return toPollResponses(List.of(saved), currentUser).getFirst();
    }

    @Transactional(readOnly = true)
    public PageResponse<PollResponse> getPolls(
            User currentUser,
            Long universityId,
            Long subjectId,
            Long paperId,
            Boolean openOnly,
            String q,
            boolean allUniversities,
            Pageable pageable) {
        Long effectiveUniversityId = (paperId == null
                && subjectId == null
                && universityId == null
                && !allUniversities
                && currentUser.getUniversity() != null)
                ? currentUser.getUniversity().getId()
                : universityId;

        Specification<Poll> spec = (root, query, cb) -> cb.or(
                cb.isNull(root.get("university")),
                cb.equal(root.get("university").get("status"), ApprovalStatus.APPROVED));

        if (effectiveUniversityId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("university").get("id"), effectiveUniversityId));
        }
        if (subjectId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("subject").get("id"), subjectId));
        }
        if (paperId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("paper").get("id"), paperId));
        }
        if (Boolean.TRUE.equals(openOnly)) {
            Instant now = Instant.now();
            spec = spec.and((root, query, cb) -> cb.and(
                    cb.isFalse(root.get("closed")),
                    cb.or(cb.isNull(root.get("closesAt")), cb.greaterThan(root.get("closesAt"), now))));
        }
        if (q != null && !q.isBlank()) {
            String pattern = "%" + q.trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) ->
                    cb.like(cb.lower(root.get("question")), pattern));
        }

        Pageable bounded = PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                pageable.getSort());

        Page<Poll> page = pollRepository.findAll(spec, bounded);
        List<PollResponse> responses = toPollResponses(page.getContent(), currentUser);
        return PageResponse.from(new PageImpl<>(responses, bounded, page.getTotalElements()));
    }

    @Transactional(readOnly = true)
    public PollResponse getPollById(User currentUser, Long id) {
        Poll poll = findPoll(id);
        if (poll.getUniversity() != null && poll.getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Poll not found");
        }
        return toPollResponses(List.of(poll), currentUser).getFirst();
    }

    @Transactional
    public PollResponse vote(User currentUser, Long pollId, VoteRequest request) {
        Poll poll = findPoll(pollId);
        if (!poll.isOpen()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This poll is closed");
        }

        PollOption targetOption = poll.getOptions().stream()
                .filter(opt -> opt.getId().equals(request.optionId()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Selected option does not belong to this poll"));

        PollVote vote = pollVoteRepository.findByPollIdAndUserId(pollId, currentUser.getId())
                .orElseGet(() -> {
                    PollVote created = new PollVote();
                    created.setPoll(poll);
                    created.setUser(currentUser);
                    return created;
                });

        vote.setOption(targetOption);
        vote.setVotedAt(Instant.now());
        pollVoteRepository.save(vote);

        return toPollResponses(List.of(poll), currentUser).getFirst();
    }

    @Transactional
    public PollResponse closePoll(User currentUser, Long pollId) {
        Poll poll = findPoll(pollId);
        assertCanManagePoll(currentUser, poll);
        poll.setClosed(true);
        Poll saved = pollRepository.save(poll);
        return toPollResponses(List.of(saved), currentUser).getFirst();
    }

    @Transactional
    public void deletePoll(User currentUser, Long pollId) {
        Poll poll = findPoll(pollId);
        assertCanManagePoll(currentUser, poll);
        pollVoteRepository.deleteByPollId(pollId);
        pollRepository.delete(poll);
    }

    private List<PollResponse> toPollResponses(List<Poll> polls, User currentUser) {
        if (polls.isEmpty()) {
            return List.of();
        }
        List<Long> pollIds = polls.stream().map(Poll::getId).toList();

        Map<Long, Long> countsByOptionId = pollVoteRepository.countVotesByOptionForPolls(pollIds)
                .stream()
                .collect(Collectors.toMap(
                        PollVoteRepository.OptionVoteCountProjection::getOptionId,
                        PollVoteRepository.OptionVoteCountProjection::getVoteCount));

        Map<Long, Long> userVoteByPollId = currentUser != null
                ? pollVoteRepository.findUserVotesForPolls(currentUser.getId(), pollIds)
                        .stream()
                        .collect(Collectors.toMap(
                                PollVoteRepository.UserPollVoteProjection::getPollId,
                                PollVoteRepository.UserPollVoteProjection::getOptionId))
                : Map.of();

        return polls.stream().map(poll -> {
            long totalVotes = poll.getOptions().stream()
                    .mapToLong(opt -> countsByOptionId.getOrDefault(opt.getId(), 0L))
                    .sum();

            List<PollOptionResponse> optionResponses = poll.getOptions().stream()
                    .map(opt -> {
                        long count = countsByOptionId.getOrDefault(opt.getId(), 0L);
                        double pct = totalVotes > 0 ? Math.round((count * 1000.0) / totalVotes) / 10.0 : 0.0;
                        return new PollOptionResponse(opt.getId(), opt.getOptionText(), count, pct);
                    })
                    .toList();

            return new PollResponse(
                    poll.getId(),
                    poll.getQuestion(),
                    poll.isOpen(),
                    poll.isClosed(),
                    poll.getClosesAt(),
                    poll.getUniversity() != null ? poll.getUniversity().getId() : null,
                    poll.getUniversity() != null ? poll.getUniversity().getName() : null,
                    poll.getSubject() != null ? poll.getSubject().getId() : null,
                    poll.getSubject() != null ? poll.getSubject().getName() : null,
                    poll.getPaper() != null ? poll.getPaper().getId() : null,
                    poll.getPaper() != null ? poll.getPaper().getTitle() : null,
                    poll.getCreatedBy().getId(),
                    poll.getCreatedBy().getFullName(),
                    poll.getCreatedBy().getRole(),
                    totalVotes,
                    userVoteByPollId.get(poll.getId()),
                    optionResponses,
                    poll.getCreatedAt()
            );
        }).toList();
    }

    private record ScopeResolution(University university, Subject subject, Paper paper) {
    }

    private ScopeResolution resolveScope(User currentUser, CreatePollRequest request) {
        if (request.paperId() != null) {
            Paper paper = paperRepository.findById(request.paperId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
            Subject subject = paper.getSubject();
            University university = subject.getCourse().getUniversity();
            if (university.getStatus() != ApprovalStatus.APPROVED) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
            }
            if (request.subjectId() != null && !request.subjectId().equals(subject.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Paper does not belong to the given subject");
            }
            if (request.universityId() != null && !request.universityId().equals(university.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Paper does not belong to the given university");
            }
            return new ScopeResolution(university, subject, paper);
        }

        if (request.subjectId() != null) {
            Subject subject = subjectRepository.findById(request.subjectId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found"));
            University university = subject.getCourse().getUniversity();
            if (university.getStatus() != ApprovalStatus.APPROVED) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
            }
            if (request.universityId() != null && !request.universityId().equals(university.getId())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Subject does not belong to the given university");
            }
            return new ScopeResolution(university, subject, null);
        }

        if (request.universityId() != null) {
            University university = universityRepository.findById(request.universityId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found"));
            if (university.getStatus() != ApprovalStatus.APPROVED) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
            }
            return new ScopeResolution(university, null, null);
        }

        return new ScopeResolution(currentUser.getUniversity(), null, null);
    }

    private List<String> cleanAndValidateOptions(List<String> rawOptions) {
        List<String> cleaned = rawOptions.stream()
                .map(String::trim)
                .toList();
        Set<String> seen = new HashSet<>();
        for (String opt : cleaned) {
            if (!seen.add(opt.toLowerCase())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Poll options must be distinct");
            }
        }
        return cleaned;
    }

    private void assertCanManagePoll(User currentUser, Poll poll) {
        if (currentUser.getRole() == Role.ADMIN) {
            return;
        }
        if (poll.getCreatedBy().getId().equals(currentUser.getId())) {
            return;
        }
        if (currentUser.getRole() == Role.UNIVERSITY_ADMIN
                && currentUser.getUniversity() != null
                && poll.getUniversity() != null
                && currentUser.getUniversity().getId().equals(poll.getUniversity().getId())) {
            return;
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                "You do not have permission to manage this poll");
    }

    private Poll findPoll(Long id) {
        return pollRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Poll not found"));
    }
}
