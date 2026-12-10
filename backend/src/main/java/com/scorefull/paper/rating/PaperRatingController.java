package com.scorefull.paper.rating;

import com.scorefull.common.PageResponse;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/papers/{paperId}/ratings")
@RequiredArgsConstructor
public class PaperRatingController {

    private final PaperRatingService paperRatingService;
    private final CurrentUserService currentUserService;

    @PostMapping
    public PaperRatingResponse rate(
            @PathVariable Long paperId,
            @Valid @RequestBody PaperRatingRequest request) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperRatingService.upsertRating(currentUser, paperId, request);
    }

    @GetMapping
    public PageResponse<PaperRatingResponse> list(
            @PathVariable Long paperId,
            @PageableDefault(size = 20) Pageable pageable) {
        return paperRatingService.getRatings(paperId, pageable);
    }

    @GetMapping("/summary")
    public PaperRatingSummary summary(@PathVariable Long paperId) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperRatingService.getSummary(currentUser, paperId);
    }

    @DeleteMapping("/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMyRating(@PathVariable Long paperId) {
        User currentUser = currentUserService.requireApprovedUser();
        paperRatingService.deleteMyRating(currentUser, paperId);
    }
}
