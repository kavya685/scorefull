package com.scorefull.academic.university;

import com.scorefull.user.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.beans.Transient;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class UniversityService {
    private final UniversityRepository universityRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    UniversityRegistrationResponse register(UniversityRegistrationRequest request) {
        String email = request.email().trim().toLowerCase();

        if(universityRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The university is already registered");
        }

        University university = University.builder()
                .name(request.name())
                .city(request.city())
                .email(request.email())
                .contact(request.contact())
                .approved(false)
                .password(passwordEncoder.encode(request.password()))
                .build();
        universityRepository.save(university);
        return new UniversityRegistrationResponse(university.getName(), "Your request has been sent to the ScoreFull admin.");
    }
}
