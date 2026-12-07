# 📚 ScoreFull

**ScoreFull** is a university-centric previous year question paper (PYQ) platform built to help students prepare smarter for exams. Students can discover, filter, and download previous year question papers organized cleanly by **University → Course → Semester → Subject**, while verified teachers and university admins keep academic catalogs accurate and exam-focused.

---

## ✨ What ScoreFull Does

### 🎓 For Students
- **Personalized University Feed:** Pick your university (and build your profile) to immediately browse courses, subjects, and papers relevant to your degree.
- **Explore Across Universities:** Switch universities anytime to explore question papers from other universities for extra practice and broader preparation.
- **Smart Filtering & Download:** Quickly narrow down papers by course, semester, subject, exam year, difficulty, and frequently asked tags, then download PDFs directly.
- **Exam-Prep Insights *(Planned)*:**
  - ⭐ **Community Ratings & "Must-Do" Votes:** Rate how hard a paper actually felt and mark papers as *Must-Do before exams* so peers know what to prioritize.
  - 🔖 **Bookmarks:** Save important papers for quick last-minute revision.
  - 📊 **Polls:** Ask or vote in student/teacher polls (e.g., unit weightage, toughest papers, or solution requests).
  - 🚩 **Report Issues:** Flag blurry scans, wrong subjects, or broken PDFs.

### 👩‍🏫 For Teachers
- **University-Verified Onboarding:** Register under your university and get verified by your university's admin.
- **Catalog & Paper Contributions:** Create courses and subjects for your university and upload previous year question papers (PDFs) with exam metadata.
- **Highlight High-Yield Papers *(Planned)*:** Tag papers as *Most Important* / *Must-Do* with short exam tips, attach solution PDFs, and run subject polls for students.

### 🏛️ For Universities (`UNIVERSITY_ADMIN`) & Platform Admin (`ADMIN`)
- **Two-Tier Verification:**
  - ScoreFull `ADMIN` reviews and approves registering universities.
  - Each approved `UNIVERSITY_ADMIN` manages and verifies teachers belonging to their own university—including revoking access if a teacher leaves.

---

## 🛠️ Tech Stack

- **Backend:** Java 21, Spring Boot 4.1.2
- **Database:** PostgreSQL + Spring Data JPA / Hibernate
- **Security:** Spring Security + OAuth2 Resource Server (Stateless HS256 JWT)
- **Validation & Utilities:** Jakarta Bean Validation, Lombok
- **Build Tool:** Maven Wrapper (`./mvnw`)

---

## 📁 Project Structure

```text
scorefull/
├── README.md
└── backend/
    ├── pom.xml
    ├── uploads/                          # Local PDF storage (gitignored)
    └── src/main/
        ├── resources/application.properties
        └── java/com/scorefull/
            ├── common/                   # Security, JWT config, CORS, status filter, global errors
            ├── user/                     # Users, roles, auth, profile, admin & university-admin APIs
            ├── academic/
            │   ├── university/           # University registration & approval
            │   ├── course/               # Courses under a university
            │   └── subject/              # Subjects & semesters under a course
            └── paper/                    # Question papers & PDF upload/download
```

---

## 🚀 Setup & Running Locally

### Prerequisites
- Java 21
- PostgreSQL running locally with a database named `scorefull`

### Environment Configuration
Create `backend/.env` (loaded via `spring.config.import=optional:file:.env[.properties]`):

```properties
DB_USER=postgres
DB_PASS=your_postgres_password
JWT_SECRET=your_at_least_32_byte_secret_key_here
ADMIN_EMAIL=admin@scorefull.com
ADMIN_PASSWORD=your_strong_admin_password
# Optional (defaults to http://localhost:3000,http://localhost:5173)
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

### Run & Test

```bash
cd backend

# Run tests
./mvnw test

# Start the backend server
./mvnw spring-boot:run
```

On startup, `AdminSeeder` automatically seeds the `ADMIN` account if it does not already exist.

---

## 🔐 Currently Implemented Backend APIs

### Auth & User Profile
- `POST /api/auth/signup` — Register as `STUDENT` or `TEACHER` (`TEACHER` requires an approved `universityId`)
- `POST /api/auth/login` — Authenticate any approved role and receive a JWT + user profile
- `GET /api/users/me` — Get the logged-in user's profile
- `PUT /api/users/me/profile` — Update `fullName`, `gender`, and (for students) switch `universityId`

### Universities & Admin Moderation
- `POST /api/universities/register` — Register a university + `UNIVERSITY_ADMIN` account (public)
- `GET /api/universities` — List approved universities (public)
- `GET /api/admin/universities?status=` — List universities by status (`ADMIN`)
- `PUT /api/admin/universities/{id}/approve` & `/reject` — Approve or reject a university (`ADMIN`)
- `GET /api/university-admin/teachers?status=` — List university teachers (`UNIVERSITY_ADMIN`)
- `PUT /api/university-admin/teachers/{id}/approve` & `/reject` — Approve, reject, or revoke a teacher (`UNIVERSITY_ADMIN`)

### Base Academic & Paper Endpoints *(next modules will expand filtering, scoping, and search)*
- `GET` / `POST /api/courses` — List or create courses
- `GET` / `POST /api/subjects` — List or create subjects (semesters 1–8)
- `GET` / `POST /api/papers` — List or create question paper metadata
- `POST` / `GET /api/papers/{id}/file` — Upload or download paper PDFs

---

## 🗺️ Backend Roadmap

- [x] **Module 1A:** University registration, `ApprovalStatus`, & super-admin approval
- [x] **Module 1B:** University-scoped teacher approval/revocation, student profiles, & JWT claims
- [x] **Module 1C:** Global exception handling & CORS configuration
- [ ] **Module 2:** Academic catalog (filtered courses/subjects, DTOs, university-scoped CRUD & duplicate guards)
- [ ] **Module 3:** Question papers (enhanced metadata, hardened PDF storage, multi-filter search & pagination, download stats)
- [ ] **Module 4:** Engagement & exam prep (student difficulty & "must-do" ratings, teacher "most important" tags, student/teacher polls, bookmarks, reporting, OpenAPI/Swagger, integration tests)
