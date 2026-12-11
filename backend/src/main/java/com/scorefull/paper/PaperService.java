package com.scorefull.paper;

import com.scorefull.academic.subject.Subject;
import com.scorefull.academic.subject.SubjectRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.common.PageResponse;
import com.scorefull.paper.bookmark.PaperBookmarkRepository;
import com.scorefull.paper.rating.PaperRatingRepository;
import com.scorefull.paper.report.PaperReportRepository;
import com.scorefull.poll.PollRepository;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.Role;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PaperService {

    private static final int MAX_PAGE_SIZE = 100;

    private final PaperRepository paperRepository;
    private final SubjectRepository subjectRepository;
    private final PaperRatingRepository paperRatingRepository;
    private final PaperBookmarkRepository paperBookmarkRepository;
    private final PaperReportRepository paperReportRepository;
    private final PollRepository pollRepository;
    private final FileStorageService fileStorageService;
    private final CurrentUserService currentUserService;

    public record DownloadPayload(Resource resource, String fileName) {
    }

    @Transactional(readOnly = true)
    public PageResponse<PaperResponse> getPapers(User currentUser, PaperFilter filter, Pageable pageable) {
        if (filter.semester() != null && (filter.semester() < 1 || filter.semester() > 8)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Semester must be between 1 and 8");
        }

        Long effectiveUniversityId = (filter.subjectId() == null
                && filter.courseId() == null
                && filter.universityId() == null
                && !filter.allUniversities()
                && currentUser.getUniversity() != null)
                ? currentUser.getUniversity().getId()
                : filter.universityId();

        Specification<Paper> spec = buildSpecification(filter, effectiveUniversityId);
        Pageable boundedPageable = PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                pageable.getSort());

        Page<Paper> paperPage = paperRepository.findAll(spec, boundedPageable);
        List<PaperResponse> enriched = toPaperResponses(paperPage.getContent(), currentUser);
        return PageResponse.from(new PageImpl<>(enriched, boundedPageable, paperPage.getTotalElements()));
    }

    private Specification<Paper> buildSpecification(PaperFilter filter, Long effectiveUniversityId) {
        Specification<Paper> spec = (root, query, cb) ->
                cb.equal(root.get("subject").get("course").get("university").get("status"), ApprovalStatus.APPROVED);

        if (effectiveUniversityId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("subject").get("course").get("university").get("id"), effectiveUniversityId));
        }
        if (filter.courseId() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("subject").get("course").get("id"), filter.courseId()));
        }
        if (filter.semester() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("subject").get("semester"), filter.semester()));
        }
        if (filter.subjectId() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("subject").get("id"), filter.subjectId()));
        }
        if (filter.examYear() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("examYear"), filter.examYear()));
        }
        if (filter.examType() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("examType"), filter.examType()));
        }
        if (filter.difficulty() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("difficulty"), filter.difficulty()));
        }
        if (filter.frequentlyAsked() != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(root.get("frequentlyAsked"), filter.frequentlyAsked()));
        }
        if (filter.teacherRecommended() != null) {
            spec = spec.and((root, query, cb) -> Boolean.TRUE.equals(filter.teacherRecommended())
                    ? cb.isTrue(root.get("teacherRecommended"))
                    : cb.or(cb.isFalse(root.get("teacherRecommended")), cb.isNull(root.get("teacherRecommended"))));
        }
        if (filter.q() != null && !filter.q().isBlank()) {
            String pattern = "%" + filter.q().trim().toLowerCase() + "%";
            spec = spec.and((root, query, cb) -> cb.or(
                    cb.like(cb.lower(root.get("title")), pattern),
                    cb.like(cb.lower(root.get("subject").get("name")), pattern)));
        }
        return spec;
    }

    @Transactional(readOnly = true)
    public PaperResponse getPaperById(User currentUser, Long id) {
        return toPaperResponse(findPaper(id), currentUser);
    }

    @Transactional(readOnly = true)
    public List<PaperResponse> toPaperResponses(List<Paper> papers, User currentUser) {
        if (papers.isEmpty()) {
            return List.of();
        }
        List<Long> paperIds = papers.stream().map(Paper::getId).toList();

        Map<Long, PaperRatingRepository.PaperRatingStatsProjection> statsByPaperId = paperRatingRepository
                .findStatsByPaperIds(paperIds)
                .stream()
                .collect(Collectors.toMap(
                        PaperRatingRepository.PaperRatingStatsProjection::getPaperId,
                        Function.identity()));

        Set<Long> bookmarkedIds = currentUser != null
                ? paperBookmarkRepository.findBookmarkedPaperIds(currentUser.getId(), paperIds)
                : Set.of();

        return papers.stream()
                .map(paper -> {
                    PaperRatingRepository.PaperRatingStatsProjection stats = statsByPaperId.get(paper.getId());
                    long ratingCount = stats != null ? stats.getRatingCount() : 0L;
                    Double avgDifficulty = stats != null && stats.getAverageDifficulty() != null
                            ? Math.round(stats.getAverageDifficulty() * 10.0) / 10.0
                            : null;
                    long mustDoCount = stats != null ? stats.getMustDoCount() : 0L;
                    boolean bookmarked = bookmarkedIds.contains(paper.getId());
                    return PaperResponse.from(paper, ratingCount, avgDifficulty, mustDoCount, bookmarked);
                })
                .toList();
    }

    private PaperResponse toPaperResponse(Paper paper, User currentUser) {
        return toPaperResponses(List.of(paper), currentUser).getFirst();
    }

    @Transactional
    public PaperResponse createPaper(User currentUser, PaperRequest request) {
        Paper paper = buildPaper(currentUser, request);
        return PaperResponse.from(paperRepository.save(paper));
    }

    @Transactional
    public PaperResponse createPaperWithFile(User currentUser, PaperRequest request, MultipartFile file) {
        Paper paper = buildPaper(currentUser, request);
        String storedName = fileStorageService.savePdf(file);
        try {
            paper.setStoredFileName(storedName);
            paper.setOriginalFileName(fileStorageService.sanitizeFilename(file.getOriginalFilename()));
            paper.setFileSize(file.getSize());
            return PaperResponse.from(paperRepository.save(paper));
        } catch (RuntimeException ex) {
            fileStorageService.deleteIfExists(storedName);
            throw ex;
        }
    }

    @Transactional
    public PaperResponse updatePaper(User currentUser, Long id, PaperRequest request) {
        Paper paper = findPaper(id);
        assertCanModifyPaper(currentUser, paper);

        Subject targetSubject = paper.getSubject().getId().equals(request.subjectId())
                ? paper.getSubject()
                : findApprovedSubjectForManagement(currentUser, request.subjectId());

        applyRequestFields(paper, request, targetSubject);
        return toPaperResponse(paperRepository.save(paper), currentUser);
    }

    @Transactional
    public PaperResponse updateRecommendation(User currentUser, Long id, PaperRecommendationRequest request) {
        Paper paper = findPaper(id);
        currentUserService.assertCanManageUniversity(
                currentUser, paper.getSubject().getCourse().getUniversity().getId());

        paper.setTeacherRecommended(request.teacherRecommended());
        paper.setTeacherNote(request.teacherNote() != null ? request.teacherNote().trim() : null);
        return toPaperResponse(paperRepository.save(paper), currentUser);
    }

    @Transactional
    public void deletePaper(User currentUser, Long id) {
        Paper paper = findPaper(id);
        assertCanModifyPaper(currentUser, paper);

        String storedFileName = paper.getStoredFileName();
        paperRatingRepository.deleteByPaperId(id);
        paperBookmarkRepository.deleteByPaperId(id);
        paperReportRepository.deleteByPaperId(id);
        pollRepository.detachPaper(id);
        paperRepository.delete(paper);
        paperRepository.flush();
        fileStorageService.deleteIfExists(storedFileName);
    }

    @Transactional
    public PaperResponse uploadFile(User currentUser, Long paperId, MultipartFile file) {
        Paper paper = findPaper(paperId);
        assertCanModifyPaper(currentUser, paper);

        String oldStoredName = paper.getStoredFileName();
        String newStoredName = fileStorageService.savePdf(file);
        try {
            paper.setStoredFileName(newStoredName);
            paper.setOriginalFileName(fileStorageService.sanitizeFilename(file.getOriginalFilename()));
            paper.setFileSize(file.getSize());
            PaperResponse response = toPaperResponse(paperRepository.save(paper), currentUser);
            fileStorageService.deleteIfExists(oldStoredName);
            return response;
        } catch (RuntimeException ex) {
            fileStorageService.deleteIfExists(newStoredName);
            throw ex;
        }
    }

    @Transactional
    public DownloadPayload prepareDownload(Long id) {
        Paper paper = findPaper(id);
        if (paper.getStoredFileName() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "This paper has no file yet");
        }

        Resource resource = fileStorageService.load(paper.getStoredFileName());
        paperRepository.incrementDownloadCount(id);

        String downloadName = paper.getOriginalFileName() != null
                ? fileStorageService.sanitizeFilename(paper.getOriginalFileName())
                : "paper-" + id + ".pdf";
        return new DownloadPayload(resource, downloadName);
    }

    private Paper buildPaper(User currentUser, PaperRequest request) {
        Subject subject = findApprovedSubjectForManagement(currentUser, request.subjectId());

        Paper paper = new Paper();
        applyRequestFields(paper, request, subject);
        paper.setUploadedBy(currentUser);
        return paper;
    }

    private Subject findApprovedSubjectForManagement(User currentUser, Long subjectId) {
        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found"));

        if (subject.getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }

        currentUserService.assertCanManageUniversity(
                currentUser, subject.getCourse().getUniversity().getId());
        return subject;
    }

    private void applyRequestFields(Paper paper, PaperRequest request, Subject subject) {
        paper.setTitle(request.title().trim());
        paper.setExamYear(request.examYear());
        paper.setExamType(request.examType() != null ? request.examType() : ExamType.OTHER);
        paper.setDifficulty(request.difficulty());
        paper.setFrequentlyAsked(request.frequentlyAsked());
        paper.setTeacherRecommended(request.teacherRecommended());
        paper.setTeacherNote(request.teacherNote() != null ? request.teacherNote().trim() : null);
        paper.setSubject(subject);
    }

    private void assertCanModifyPaper(User currentUser, Paper paper) {
        currentUserService.assertCanManageUniversity(
                currentUser, paper.getSubject().getCourse().getUniversity().getId());

        if (currentUser.getRole() == Role.TEACHER
                && paper.getUploadedBy() != null
                && !paper.getUploadedBy().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Teachers can only edit or delete papers they uploaded");
        }
    }

    private Paper findPaper(Long id) {
        return paperRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
    }
}
