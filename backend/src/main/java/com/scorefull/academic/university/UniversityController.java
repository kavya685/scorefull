package com.scorefull.academic.university;

import java.util.List;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/universities")
@RequiredArgsConstructor
public class UniversityController {

    private final UniversityRepository universityRepository;
    private final UniversityService universityService;

    @PostMapping("/register")
    public UniversityRegistrationResponse register(@Valid @RequestBody UniversityRegistrationRequest request) {
        return universityService.register(request);
    }

    @GetMapping
    public List<University> getAll() {
        return universityRepository.findByApproved(true);
    }
}