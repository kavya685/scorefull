package com.scorefull.paper.bookmark;

import java.time.Instant;

public record BookmarkResponse(
        Long id,
        Long paperId,
        Instant createdAt
) {
    public static BookmarkResponse from(PaperBookmark bookmark) {
        return new BookmarkResponse(
                bookmark.getId(),
                bookmark.getPaper().getId(),
                bookmark.getCreatedAt()
        );
    }
}
