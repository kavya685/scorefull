package com.scorefull.paper;

import com.scorefull.academic.subject.Subject;
import com.scorefull.academic.subject.SubjectRepository;
import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.CurrentUserService;
import com.scorefull.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PaperService {

    private final PaperRepository paperRepository;
    private final SubjectRepository subjectRepository;
    private final FileStorageService fileStorageService;
    private final CurrentUserService currentUserService;

    public record DownloadPayload(Resource resource, String fileName) {
    }

    @Transactional(readOnly = true)
    public List<PaperResponse> getPapers(Long subjectId) {
        List<Paper> papers = subjectId != null
                ? paperRepository.findBySubjectId(subjectId)
                : paperRepository.findAll();
        return papers.stream()
                .map(PaperResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PaperResponse getPaperById(Long id) {
        return PaperResponse.from(findPaper(id));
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
    public PaperResponse uploadFile(User currentUser, Long paperId, MultipartFile file) {
        Paper paper = findPaper(paperId);
        currentUserService.assertCanManageUniversity(
                currentUser, paper.getSubject().getCourse().getUniversity().getId());

        String oldStoredName = paper.getStoredFileName();
        String newStoredName = fileStorageService.savePdf(file);
        try {
            paper.setStoredFileName(newStoredName);
            paper.setOriginalFileName(fileStorageService.sanitizeFilename(file.getOriginalFilename()));
            paper.setFileSize(file.getSize());
            PaperResponse response = PaperResponse.from(paperRepository.save(paper));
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
        Subject subject = subjectRepository.findById(request.subjectId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Subject not found"));

        if (subject.getCourse().getUniversity().getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "University is not approved yet");
        }

        currentUserService.assertCanManageUniversity(
                currentUser, subject.getCourse().getUniversity().getId());

        Paper paper = new Paper();
        paper.setTitle(request.title().trim());
        paper.setExamYear(request.examYear());
        paper.setExamType(request.examType() != null ? request.examType() : ExamType.OTHER);
        paper.setDifficulty(request.difficulty());
        paper.setFrequentlyAsked(request.frequentlyAsked());
        paper.setTeacherRecommended(request.teacherRecommended());
        paper.setTeacherNote(request.teacherNote() != null ? request.teacherNote().trim() : null);
        paper.setSubject(subject);
        paper.setUploadedBy(currentUser);
        return paper;
    }

    private Paper findPaper(Long id) {
        return paperRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paper not found"));
    }
}
