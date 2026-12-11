package com.scorefull.academic.university;

import com.scorefull.common.ApprovalStatus;
import com.scorefull.user.Role;
import com.scorefull.user.User;
import com.scorefull.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UniversityService {
    private final UniversityRepository universityRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;

    @Transactional
    public UniversityRegistrationResponse register(UniversityRegistrationRequest request) {
        String email = request.email().trim().toLowerCase();
        String universityName = request.name().trim();

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is already registered");
        }
        if (universityRepository.existsByNameIgnoreCase(universityName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This university is already registered");
        }

        University university = University.builder()
                .name(universityName)
                .city(request.city().trim())
                .contact(request.contact().trim())
                .status(ApprovalStatus.PENDING)
                .build();
        University savedUniversity = universityRepository.save(university);

        User admin = new User();
        admin.setFullName(request.adminFullName().trim());
        admin.setEmail(email);
        admin.setPassword(passwordEncoder.encode(request.password()));
        admin.setRole(Role.UNIVERSITY_ADMIN);
        admin.setStatus(ApprovalStatus.PENDING);
        admin.setUniversity(savedUniversity);
        userRepository.save(admin);

        return new UniversityRegistrationResponse(
                savedUniversity.getId(),
                savedUniversity.getName(),
                savedUniversity.getStatus(),
                "Your request has been sent to the ScoreFull admin.");
    }

    public List<UniversityResponse> getApprovedUniversities() {
        return getUniversitiesByStatus(ApprovalStatus.APPROVED);
    }

    public UniversityResponse getApprovedUniversityById(Long id) {
        University university = universityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found"));
        if (university.getStatus() != ApprovalStatus.APPROVED) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found");
        }
        return UniversityResponse.from(university);
    }

    public List<UniversityResponse> getUniversitiesByStatus(ApprovalStatus status) {
        List<University> universities = status != null
                ? universityRepository.findByStatus(status)
                : universityRepository.findAll();
        return universities.stream()
                .map(UniversityResponse::from)
                .toList();
    }

    @Transactional
    public UniversityResponse approveUniversity(Long id) {
        return updateUniversityStatus(id, ApprovalStatus.APPROVED);
    }

    @Transactional
    public UniversityResponse rejectUniversity(Long id) {
        return updateUniversityStatus(id, ApprovalStatus.REJECTED);
    }

    private UniversityResponse updateUniversityStatus(Long id, ApprovalStatus status) {
        University university = universityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "University not found"));

        university.setStatus(status);
        University saved = universityRepository.save(university);

        List<User> universityAdmins = userRepository.findByUniversityIdAndRole(id, Role.UNIVERSITY_ADMIN);
        for (User admin : universityAdmins) {
            admin.setStatus(status);
        }
        userRepository.saveAll(universityAdmins);

        return UniversityResponse.from(saved);
    }
}
