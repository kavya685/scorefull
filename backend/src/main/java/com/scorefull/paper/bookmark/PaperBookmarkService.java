package com.scorefull.paper.bookmark;

import com.scorefull.common.ApprovalStatus;
import com.scorefull.common.PageResponse;
import com.scorefull.paper.Paper;
import com.scorefull.paper.PaperRepository;
import com.scorefull.paper.PaperResponse;
import com.scorefull.paper.PaperService;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PaperBookmarkService {

    private static final int MAX_PAGE_SIZE = 100;

    private final PaperBookmarkRepository paperBookmarkRepository;
    private final PaperRepository paperRepository;
    private final PaperService paperService;

    @Transactional
    public BookmarkResponse addBookmark(User currentUser, Long paperId) {
        Paper paper = paperRepository.findById(paperId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
        if (paper.getSubject().getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found");
        }

        PaperBookmark bookmark = paperBookmarkRepository
                .findByUserIdAndPaperId(currentUser.getId(), paperId)
                .orElseGet(() -> {
                    PaperBookmark created = new PaperBookmark();
                    created.setUser(currentUser);
                    created.setPaper(paper);
                    return paperBookmarkRepository.save(created);
                });

        return BookmarkResponse.from(bookmark);
    }

    @Transactional(readOnly = true)
    public PageResponse<PaperResponse> getMyBookmarks(User currentUser, Pageable pageable) {
        Pageable bounded = PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                pageable.getSort());

        Page<PaperBookmark> page = paperBookmarkRepository
                .findByUserIdAndPaperSubjectCourseUniversityStatusOrderByCreatedAtDesc(
                        currentUser.getId(), ApprovalStatus.APPROVED, bounded);

        List<Paper> papers = page.getContent().stream()
                .map(PaperBookmark::getPaper)
                .toList();
        List<PaperResponse> responses = paperService.toPaperResponses(papers, currentUser);
        return PageResponse.from(new PageImpl<>(responses, bounded, page.getTotalElements()));
    }

    @Transactional
    public void removeBookmark(User currentUser, Long paperId) {
        paperBookmarkRepository.deleteByUserIdAndPaperId(currentUser.getId(), paperId);
    }
}
