package com.scorefull.academic.university;

import java.util.List;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/universities")
@RequiredArgsConstructor
public class UniversityController {

    private final UniversityService universityService;

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UniversityRegistrationResponse register(@Valid @RequestBody UniversityRegistrationRequest request) {
        return universityService.register(request);
    }

    @GetMapping
    public List<UniversityResponse> getAll() {
        return universityService.getApprovedUniversities();
    }

    @GetMapping("/{id}")
    public UniversityResponse getById(@PathVariable Long id) {
        return universityService.getApprovedUniversityById(id);
    }
}