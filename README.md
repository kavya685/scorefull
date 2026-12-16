# 📚 ScoreFull

**ScoreFull** is a university-centric previous year question paper (PYQ) platform built to help students prepare smarter for exams. Students can discover, filter, rate, bookmark, and download previous year question papers organized cleanly by **University → Course → Semester → Subject**, while verified teachers and university admins keep academic catalogs accurate and exam-focused.

---

## 📸 Screenshots

![ScoreFull Landing Page (Dark Mode)](docs/screenshots/landing-dark.png)

---

## ✨ What ScoreFull Does

### 🎓 For Students
- **Personalized University Feed:** Pick your university in your profile to automatically load courses, subjects, papers, and polls relevant to your university.
- **Explore Across Universities:** Switch universities anytime in your profile or filter explicitly by another `universityId` / `allUniversities=true` to explore question papers from any approved university.
- **Smart Filtering, Shareable Links & Inline PDF Preview:** Filter papers by course, semester (`1–8`), subject, exam year, exam type, difficulty, frequently asked, teacher-recommended, has solution, and keyword search (`q`), then preview PDFs inline, copy direct share links (`/papers?paperId=...`), or download directly.
- **Exam Prep Spotlight & Visual Difficulty Meters:** Spotlight cards surface teacher-recommended & high-yield papers with visual difficulty + peer rating meters.
- **Community Ratings & "Must-Do" Votes:** Rate how hard a paper felt (`1–5`), mark it as *Must-Do before exams*, and leave short exam tips—helping peers spot high-yield papers.
- **Bookmarks:** Save important papers for quick last-minute revision.
- **Polls:** Create and vote in student/teacher polls scoped to a university, subject, or specific paper (with direct links back to the paper).
- **Report Issues:** Flag broken PDFs, blurry scans, wrong subjects/years, or duplicates for moderation and track resolution status.

### 👩‍🏫 For Teachers
- **University-Verified Onboarding:** Register under an approved university and get verified by your university's admin.
- **Catalog & Paper Contributions:** Create/manage courses and subjects for your university, upload question papers and solution PDFs with validation, and monitor quick upload/download stats in the Teacher Hub.
- **Highlight High-Yield Papers:** Tag papers as *Most Important* (`teacherRecommended`) with exam-prep notes (`teacherNote`), and run polls for students.

### 🏛️ For Universities (`UNIVERSITY_ADMIN`) & Platform Admin (`ADMIN`)
- **Two-Tier Moderation:**
  - ScoreFull `ADMIN` reviews, approves, or rejects registering universities.
  - Each approved `UNIVERSITY_ADMIN` manages and verifies teachers belonging to their own university—including revoking access immediately if a teacher leaves.
  - Both `UNIVERSITY_ADMIN` (scoped to their university) and `ADMIN` can review and resolve/dismiss reported paper issues.

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Java 21, Spring Boot 4.1.2
- **Database:** PostgreSQL + Spring Data JPA / Hibernate (H2 for isolated test profile)
- **Security:** Spring Security + OAuth2 Resource Server (Stateless HS256 JWT + live account status filter)
- **API Docs:** SpringDoc OpenAPI / Swagger UI (`3.2.1`)
- **Validation & Utilities:** Jakarta Bean Validation, Lombok
- **Build Tools:** Maven Wrapper (`./mvnw`), npm

---

## 📁 Project Structure

```text
scorefull/
├── README.md
├── docs/screenshots/                     # README screenshots
├── frontend/                             # React + Vite + TypeScript + Tailwind CSS app
│   ├── vite.config.ts                    # Vite dev server & /api proxy to :8080
│   └── src/
│       ├── components/                   # Navbar, PaperCard, DifficultyMeter, Spotlight, PDF Modal, Polls, Moderation
│       ├── context/                      # AuthContext (JWT session), ThemeContext (Dark/Light mode)
│       ├── lib/                          # API client, authenticated Blob PDF fetcher, formatters
│       ├── pages/                        # Home, Auth, Papers, Bookmarks, Polls, Profile, Teacher Hub, Admin Consoles
│       └── types/                        # TypeScript interfaces matching backend DTOs
└── backend/
    ├── pom.xml
    ├── uploads/                          # Local PDF storage (gitignored)
    └── src/main/
        ├── resources/application.properties
        └── java/com/scorefull/
            ├── common/                   # Security, JWT config, CORS, OpenAPI, pagination, status filter, global errors
            ├── user/                     # Users, roles, auth, profile, admin & university-admin APIs
            ├── academic/
            │   ├── university/           # University registration & approval
            │   ├── course/               # University-scoped courses
            │   └── subject/              # Subjects & semesters under courses
            ├── paper/                    # Papers, multi-filter search, PDF storage
            │   ├── rating/               # Student difficulty & must-do ratings
            │   ├── bookmark/             # Saved papers
            │   └── report/               # Issue reporting & moderation
            └── poll/                     # Student & teacher polls
```

---

## 🚀 Setup & Running Locally

### Prerequisites
- Java 21
- Node.js 20+ & npm
- PostgreSQL running locally with a database named `scorefull`

### Backend Environment Configuration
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

### Run Backend, Frontend & Tests

```bash
# 1. Start the backend server (from backend/)
cd backend
./mvnw test                  # Run unit & integration tests
./mvnw spring-boot:run       # Starts on http://localhost:8080

# 2. Start the frontend dev server (from frontend/ in a second terminal)
cd frontend
npm install
npm run dev                  # Starts on http://localhost:5173 (proxies /api to :8080)
```

Once running, open the app at **`http://localhost:5173`** and **Swagger UI** at **`http://localhost:8080/swagger-ui.html`** (OpenAPI JSON at `/v3/api-docs`). On startup, `AdminSeeder` automatically seeds the `ADMIN` account if it does not already exist.

---

## 🔐 Backend API Overview

### Auth & Profile
- `POST /api/auth/signup` — Register as `STUDENT` or `TEACHER` (`TEACHER` requires an approved `universityId`)
- `POST /api/auth/login` — Authenticate any approved role and receive a JWT + user profile
- `GET /api/users/me` — Get the logged-in user's profile
- `PUT /api/users/me/profile` — Update `fullName`, `gender`, and (for students) switch `universityId`
- `PUT /api/users/me/password` — Change current user's password

### Universities & Admin Moderation
- `POST /api/universities/register` — Register a university + `UNIVERSITY_ADMIN` account (public)
- `GET /api/universities` & `GET /api/universities/{id}` — List or fetch approved universities (public)
- `GET /api/admin/universities?status=` — List universities (`ADMIN`)
- `PUT /api/admin/universities/{id}/approve` & `/reject` — Approve or reject a university (`ADMIN`)
- `GET /api/university-admin/teachers?status=` — List teachers for your university (`UNIVERSITY_ADMIN`)
- `PUT /api/university-admin/teachers/{id}/approve` & `/reject` — Approve, reject, or revoke a teacher (`UNIVERSITY_ADMIN`)

### Academic Catalog (`TEACHER` / `UNIVERSITY_ADMIN` / `ADMIN` for writes, university-scoped)
- `GET /api/courses?universityId=&q=&allUniversities=` & `GET /api/courses/{id}`
- `POST /api/courses`, `PUT /api/courses/{id}`, `DELETE /api/courses/{id}`
- `GET /api/subjects?courseId=&universityId=&semester=&q=&allUniversities=` & `GET /api/subjects/{id}`
- `POST /api/subjects`, `PUT /api/subjects/{id}`, `DELETE /api/subjects/{id}`

### Question Papers, Solutions, Ratings, Bookmarks & Reports
- `GET /api/papers` — Paginated search & filtering (`universityId`, `courseId`, `semester`, `subjectId`, `examYear`, `examType`, `difficulty`, `frequentlyAsked`, `teacherRecommended`, `hasSolution`, `q`, `allUniversities`, `page`, `size`, `sort` including `mustDoCount` & `averageDifficulty`)
- `GET /api/papers/{id}`, `GET /api/papers/{id}/file`
- `POST /api/papers`, `POST /api/papers/upload` (single-step multipart), `POST /api/papers/{id}/file`, `PUT /api/papers/{id}`, `DELETE /api/papers/{id}`
- `POST /api/papers/{id}/solution`, `GET /api/papers/{id}/solution`, `DELETE /api/papers/{id}/solution` — Attach, download, or remove solution/answer key PDFs
- `PATCH /api/papers/{id}/recommendation` — Teacher / admin recommendation & exam tip
- `POST /api/papers/{paperId}/ratings`, `GET /api/papers/{paperId}/ratings`, `GET /api/papers/{paperId}/ratings/summary`, `DELETE /api/papers/{paperId}/ratings/me`
- `GET /api/bookmarks`, `POST /api/bookmarks/{paperId}`, `DELETE /api/bookmarks/{paperId}`
- `POST /api/papers/{paperId}/reports`, `GET /api/reports/me`, `GET /api/reports`, `PATCH /api/reports/{id}`

### Polls
- `POST /api/polls` — Create a poll (optionally scoped to `universityId`, `subjectId`, or `paperId`)
- `GET /api/polls?universityId=&subjectId=&paperId=&openOnly=&q=&allUniversities=` & `GET /api/polls/{id}`
- `POST /api/polls/{id}/vote`, `PATCH /api/polls/{id}/close`, `DELETE /api/polls/{id}`

---

## 🗺️ Backend Roadmap

- [x] **Module 1A:** University registration, `ApprovalStatus`, & super-admin approval
- [x] **Module 1B:** University-scoped teacher approval/revocation, student profiles, & JWT claims
- [x] **Module 1C:** Global exception handling & CORS configuration
- [x] **Module 2:** Academic catalog (filtered courses/subjects, DTOs, university-scoped CRUD & duplicate/delete guards)
- [x] **Module 3:** Question papers (metadata, hardened PDF storage, multi-filter search & pagination, edit/delete, teacher recommendations, download stats)
- [x] **Module 4:** Student difficulty & "must-do" ratings, bookmarks, polls, issue reporting & moderation, Swagger/OpenAPI docs, and end-to-end integration tests

## 🖥️ Frontend Roadmap

- [x] **FE-1:** Vite + React + TypeScript + Tailwind CSS v4 foundation, Dark/Light mode toggle, JWT Auth, University registration, & Profile/Password/University switcher
- [x] **FE-2:** Student discovery feed, cascading Course/Semester/Subject filters, Exam Prep Spotlight cards, visual difficulty meters, & inline authenticated PDF preview + download
- [x] **FE-3:** Student 1–5 difficulty & *Must-Do* ratings, bookmarks page, scoped campus/subject/paper polls, & issue reporting + status tracker
- [x] **FE-4:** Teacher Hub (Course/Subject CRUD, multipart paper & solution PDF uploads, spotlighting, upload/download stats & search) and University Admin / Platform Admin moderation consoles
- [x] **Polish:** Direct shareable paper deep-links (`/papers?paperId=...`) across reports & polls, and custom brand SVG favicon
