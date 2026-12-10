package com.scorefull.paper.bookmark;

import com.scorefull.common.PageResponse;
import com.scorefull.paper.PaperResponse;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/bookmarks")
@RequiredArgsConstructor
public class PaperBookmarkController {

    private final PaperBookmarkService paperBookmarkService;
    private final CurrentUserService currentUserService;

    @GetMapping
    public PageResponse<PaperResponse> list(@PageableDefault(size = 20) Pageable pageable) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperBookmarkService.getMyBookmarks(currentUser, pageable);
    }

    @PostMapping("/{paperId}")
    @ResponseStatus(HttpStatus.CREATED)
    public BookmarkResponse add(@PathVariable Long paperId) {
        User currentUser = currentUserService.requireApprovedUser();
        return paperBookmarkService.addBookmark(currentUser, paperId);
    }

    @DeleteMapping("/{paperId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long paperId) {
        User currentUser = currentUserService.requireApprovedUser();
        paperBookmarkService.removeBookmark(currentUser, paperId);
    }
}
