package com.scorefull.poll;

import com.scorefull.common.PageResponse;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/polls")
@RequiredArgsConstructor
public class PollController {

    private final PollService pollService;
    private final CurrentUserService currentUserService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PollResponse create(@Valid @RequestBody CreatePollRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return pollService.createPoll(currentUser, request);
    }

    @GetMapping
    public PageResponse<PollResponse> list(
            @RequestParam(required = false) Long universityId,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Long paperId,
            @RequestParam(required = false) Boolean openOnly,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "false") boolean allUniversities,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        User currentUser = currentUserService.requireApprovedUser();
        return pollService.getPolls(currentUser, universityId, subjectId, paperId, openOnly, q, allUniversities, pageable);
    }

    @GetMapping("/{id}")
    public PollResponse getById(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        return pollService.getPollById(currentUser, id);
    }

    @PostMapping("/{id}/vote")
    public PollResponse vote(@PathVariable Long id, @Valid @RequestBody VoteRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return pollService.vote(currentUser, id, request);
    }

    @PatchMapping("/{id}/close")
    public PollResponse close(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        return pollService.closePoll(currentUser, id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        User currentUser = currentUserService.requireApprovedUser();
        pollService.deletePoll(currentUser, id);
    }
}
