package com.scorefull;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.stream.Stream;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ScorefullIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @AfterAll
    static void cleanTestUploads() throws IOException {
        Path uploads = Path.of("target/test-uploads");
        if (Files.exists(uploads)) {
            try (Stream<Path> paths = Files.walk(uploads)) {
                paths.sorted(Comparator.reverseOrder())
                        .forEach(path -> {
                            try {
                                Files.deleteIfExists(path);
                            } catch (IOException ignored) {
                            }
                        });
            }
        }
    }

    @Test
    void openApiDocsAreAccessible() throws Exception {
        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("ScoreFull API")));
    }

    @Test
    void fullPlatformFlowAndAccessControl() throws Exception {
        String adminToken = login("admin@scorefull.test", "AdminPass123!");

        // 1. Register two universities (public)
        long univAId = registerUniversity("Alpha University", "Ahmedabad", "9990001111",
                "Alpha Admin", "admin@alpha.edu", "Password123!");
        long univBId = registerUniversity("Beta University", "Pune", "9990002222",
                "Beta Admin", "admin@beta.edu", "Password123!");

        // Public list is empty before admin approval
        mockMvc.perform(get("/api/universities"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        // Pending university admin cannot login yet
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"admin@alpha.edu","password":"Password123!"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/universities/{id}", univAId))
                .andExpect(status().isNotFound());

        // Super-admin approves both universities
        mockMvc.perform(put("/api/admin/universities/{id}/approve", univAId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")));

        mockMvc.perform(put("/api/admin/universities/{id}/approve", univBId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/universities"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mockMvc.perform(get("/api/universities/{id}", univAId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Alpha University")));

        String univAAdminToken = login("admin@alpha.edu", "Password123!");
        String univBAdminToken = login("admin@beta.edu", "Password123!");

        // 2. Teacher signs up under Alpha University -> approved by Alpha University Admin
        MvcResult teacherSignup = mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Prof. Rao",
                                  "email": "rao@alpha.edu",
                                  "password": "Password123!",
                                  "role": "TEACHER",
                                  "universityId": %d,
                                  "gender": "MALE"
                                }
                                """.formatted(univAId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("PENDING")))
                .andReturn();
        long teacherId = readLong(teacherSignup, "$.id");

        // Beta University Admin cannot approve Alpha's teacher
        mockMvc.perform(put("/api/university-admin/teachers/{id}/approve", teacherId)
                        .header("Authorization", "Bearer " + univBAdminToken))
                .andExpect(status().isForbidden());

        // Alpha University Admin approves Teacher
        mockMvc.perform(put("/api/university-admin/teachers/{id}/approve", teacherId)
                        .header("Authorization", "Bearer " + univAAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")));

        String teacherToken = login("rao@alpha.edu", "Password123!");

        // 3. Courses & Subjects with scoping and duplicate/delete guards
        MvcResult courseRes = mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"B.Tech CSE"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.universityId", is((int) univAId)))
                .andReturn();
        long courseId = readLong(courseRes, "$.id");

        // Duplicate course rejected
        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"b.tech cse"}
                                """))
                .andExpect(status().isConflict());

        // Cross-university course creation rejected
        mockMvc.perform(post("/api/courses")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"BBA","universityId":%d}
                                """.formatted(univBId)))
                .andExpect(status().isForbidden());

        MvcResult subjectRes = mockMvc.perform(post("/api/subjects")
                        .header("Authorization", "Bearer " + univAAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Operating Systems","semester":5,"courseId":%d}
                                """.formatted(courseId)))
                .andExpect(status().isCreated())
                .andReturn();
        long subjectId = readLong(subjectRes, "$.id");

        // Deleting course with subjects is blocked
        mockMvc.perform(delete("/api/courses/{id}", courseId)
                        .header("Authorization", "Bearer " + univAAdminToken))
                .andExpect(status().isConflict());

        // 4. Papers: reject invalid PDF, upload valid PDF, tag recommendation
        MockMultipartFile paperJsonPart = new MockMultipartFile(
                "paper",
                "",
                MediaType.APPLICATION_JSON_VALUE,
                """
                {
                  "title": "OS End-Sem 2024",
                  "examYear": 2024,
                  "subjectId": %d,
                  "examType": "END_SEM",
                  "difficulty": "HARD",
                  "frequentlyAsked": true,
                  "teacherRecommended": false
                }
                """.formatted(subjectId).getBytes(StandardCharsets.UTF_8));

        MockMultipartFile fakePdf = new MockMultipartFile(
                "file", "fake.pdf", MediaType.APPLICATION_PDF_VALUE, "not-a-pdf".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/papers/upload")
                        .file(paperJsonPart)
                        .file(fakePdf)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile validPdf = new MockMultipartFile(
                "file",
                "os-2024.pdf",
                MediaType.APPLICATION_PDF_VALUE,
                "%PDF-1.4\n%test-content\n".getBytes(StandardCharsets.UTF_8));
        MvcResult paperRes = mockMvc.perform(multipart("/api/papers/upload")
                        .file(paperJsonPart)
                        .file(validPdf)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.hasFile", is(true)))
                .andReturn();
        long paperId = readLong(paperRes, "$.id");

        mockMvc.perform(patch("/api/papers/{id}/recommendation", paperId)
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"teacherRecommended":true,"teacherNote":"Must practice Q2 and Q5"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.teacherRecommended", is(true)))
                .andExpect(jsonPath("$.teacherNote", is("Must practice Q2 and Q5")));

        // 5. Student signup, default university feed, switching university, ratings, bookmarks, download
        mockMvc.perform(post("/api/auth/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Asha Patel",
                                  "email": "asha@student.edu",
                                  "password": "Password123!",
                                  "role": "STUDENT",
                                  "universityId": %d,
                                  "gender": "FEMALE"
                                }
                                """.formatted(univAId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("APPROVED")));

        String studentToken = login("asha@student.edu", "Password123!");

        // Defaults to Alpha University papers
        mockMvc.perform(get("/api/papers")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)));

        // Student switches home university to Beta, then explicitly queries Alpha
        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Asha Patel","gender":"FEMALE","universityId":%d}
                                """.formatted(univBId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.universityId", is((int) univBId)));

        mockMvc.perform(get("/api/papers")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(0)));

        mockMvc.perform(get("/api/papers")
                        .param("universityId", String.valueOf(univAId))
                        .param("q", "operating")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)));

        // Teacher cannot switch universities via profile
        mockMvc.perform(put("/api/users/me/profile")
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Prof. Rao","universityId":%d}
                                """.formatted(univBId)))
                .andExpect(status().isForbidden());

        // Student rates & bookmarks paper
        mockMvc.perform(post("/api/papers/{id}/ratings", paperId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"difficultyScore":4,"mustDo":true,"review":"Tough numericals"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.difficultyScore", is(4)));

        mockMvc.perform(get("/api/papers/{id}/ratings/summary", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalRatings", is(1)))
                .andExpect(jsonPath("$.averageDifficulty", is(4.0)))
                .andExpect(jsonPath("$.mustDoCount", is(1)));

        mockMvc.perform(post("/api/bookmarks/{id}", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/bookmarks")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].bookmarked", is(true)))
                .andExpect(jsonPath("$.content[0].ratingCount", is(1)));

        // Download increments downloadCount
        mockMvc.perform(get("/api/papers/{id}/file", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        mockMvc.perform(get("/api/papers/{id}", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.downloadCount", is(1)));

        // Solution PDF upload, filter, download, and delete
        MockMultipartFile solutionPdf = new MockMultipartFile(
                "file",
                "os-2024-solution.pdf",
                MediaType.APPLICATION_PDF_VALUE,
                "%PDF-1.4\n%solution-content\n".getBytes(StandardCharsets.UTF_8));
        mockMvc.perform(multipart("/api/papers/{id}/solution", paperId)
                        .file(solutionPdf)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasSolution", is(true)));

        mockMvc.perform(get("/api/papers")
                        .param("allUniversities", "true")
                        .param("hasSolution", "true")
                        .param("sort", "mustDoCount,desc")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)));

        mockMvc.perform(get("/api/papers")
                        .param("allUniversities", "true")
                        .param("sort", "averageDifficulty,desc")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements", is(1)));

        mockMvc.perform(get("/api/papers/{id}/solution", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF));

        mockMvc.perform(delete("/api/papers/{id}/solution", paperId)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.hasSolution", is(false)));

        // Re-upload solution so paper delete cleans up both PDFs
        mockMvc.perform(multipart("/api/papers/{id}/solution", paperId)
                        .file(solutionPdf)
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isOk());

        // Student password change
        mockMvc.perform(put("/api/users/me/password")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"WrongPass!","newPassword":"NewPassword123!"}
                                """))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/users/me/password")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"Password123!","newPassword":"NewPassword123!"}
                                """))
                .andExpect(status().isNoContent());

        studentToken = login("asha@student.edu", "NewPassword123!");

        // 6. Polls: create, vote, switch vote, close
        MvcResult pollRes = mockMvc.perform(post("/api/polls")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "question": "Which unit was hardest?",
                                  "options": ["Unit 3", "Unit 4"],
                                  "paperId": %d
                                }
                                """.formatted(paperId)))
                .andExpect(status().isCreated())
                .andReturn();
        long pollId = readLong(pollRes, "$.id");
        long option1Id = readLong(pollRes, "$.options[0].id");
        long option2Id = readLong(pollRes, "$.options[1].id");

        mockMvc.perform(post("/api/polls/{id}/vote", pollId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"optionId":%d}
                                """.formatted(option1Id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes", is(1)));

        mockMvc.perform(post("/api/polls/{id}/vote", pollId)
                        .header("Authorization", "Bearer " + teacherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"optionId":%d}
                                """.formatted(option2Id)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalVotes", is(2)));

        mockMvc.perform(patch("/api/polls/{id}/close", pollId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.open", is(false)));

        mockMvc.perform(post("/api/polls/{id}/vote", pollId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"optionId":%d}
                                """.formatted(option2Id)))
                .andExpect(status().isBadRequest());

        // 7. Paper reports & moderation
        MvcResult reportRes = mockMvc.perform(post("/api/papers/{id}/reports", paperId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason":"BLURRY_SCAN","description":"Page 2 is hard to read"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("OPEN")))
                .andReturn();
        long reportId = readLong(reportRes, "$.id");

        // Duplicate open report blocked
        mockMvc.perform(post("/api/papers/{id}/reports", paperId)
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"reason":"BLURRY_SCAN"}
                                """))
                .andExpect(status().isConflict());

        // Beta admin cannot resolve Alpha's report
        mockMvc.perform(patch("/api/reports/{id}", reportId)
                        .header("Authorization", "Bearer " + univBAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"RESOLVED","resolutionNote":"Fixed"}
                                """))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/reports/{id}", reportId)
                        .header("Authorization", "Bearer " + univAAdminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"RESOLVED","resolutionNote":"Re-uploaded clear scan"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("RESOLVED")));

        // 8. Post-approval teacher revocation immediately invalidates active JWT
        mockMvc.perform(put("/api/university-admin/teachers/{id}/reject", teacherId)
                        .header("Authorization", "Bearer " + univAAdminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("REJECTED")));

        mockMvc.perform(get("/api/users/me")
                        .header("Authorization", "Bearer " + teacherToken))
                .andExpect(status().isForbidden());

        // 9. Deleting paper cleans up child ratings/bookmarks/reports and detaches polls
        mockMvc.perform(delete("/api/papers/{id}", paperId)
                        .header("Authorization", "Bearer " + univAAdminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/papers/{id}", paperId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isNotFound());

        // 10. Rejecting a university hides its courses/subjects/polls from direct GET /{id}
        mockMvc.perform(put("/api/admin/universities/{id}/reject", univAId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("REJECTED")));

        mockMvc.perform(get("/api/universities/{id}", univAId))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/courses/{id}", courseId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/subjects/{id}", subjectId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/polls/{id}", pollId)
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isNotFound());
    }

    private long registerUniversity(
            String name, String city, String contact,
            String adminFullName, String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/universities/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "%s",
                                  "city": "%s",
                                  "contact": "%s",
                                  "adminFullName": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(name, city, contact, adminFullName, email, password)))
                .andExpect(status().isCreated())
                .andReturn();
        return readLong(result, "$.id");
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn();
        return JsonPath.read(result.getResponse().getContentAsString(), "$.token");
    }

    private long readLong(MvcResult result, String path) throws Exception {
        Number value = JsonPath.read(result.getResponse().getContentAsString(), path);
        return value.longValue();
    }
}
