export type Role = 'ADMIN' | 'STUDENT' | 'TEACHER' | 'UNIVERSITY_ADMIN';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  gender: Gender | null;
  status: ApprovalStatus;
  universityId: number | null;
  universityName: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: UserResponse;
}

export interface SignupRequest {
  fullName: string;
  email: string;
  password: string;
  role: 'STUDENT' | 'TEACHER';
  universityId?: number | null;
  gender?: Gender | null;
}

export interface UpdateProfileRequest {
  fullName: string;
  gender?: Gender | null;
  universityId?: number | null;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface UniversityResponse {
  id: number;
  name: string;
  city: string;
  contact: string;
  status: ApprovalStatus;
  createdAt: string;
}

export interface UniversityRegistrationRequest {
  name: string;
  city: string;
  contact: string;
  adminFullName: string;
  email: string;
  password: string;
}

export interface UniversityRegistrationResponse {
  id: number;
  name: string;
  status: ApprovalStatus;
  message: string;
}

export interface ApiErrorResponse {
  timestamp?: string;
  status: number;
  error: string;
  message: string;
  path?: string;
  fieldErrors?: Record<string, string>;
}

export type ExamType =
  | 'MID_SEM'
  | 'END_SEM'
  | 'INTERNAL'
  | 'SUPPLEMENTARY'
  | 'PRACTICAL'
  | 'OTHER';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface CourseResponse {
  id: number;
  name: string;
  universityId: number;
  universityName: string;
}

export interface SubjectResponse {
  id: number;
  name: string;
  semester: number;
  courseId: number;
  courseName: string;
  universityId: number;
  universityName: string;
}

export interface PaperResponse {
  id: number;
  title: string;
  examYear: number;
  examType: ExamType;
  difficulty: Difficulty | null;
  frequentlyAsked: boolean;
  teacherRecommended: boolean;
  teacherNote: string | null;
  subjectId: number;
  subjectName: string;
  semester: number;
  courseId: number;
  courseName: string;
  universityId: number;
  universityName: string;
  uploadedById: number | null;
  uploadedByName: string | null;
  originalFileName: string | null;
  fileSize: number | null;
  hasFile: boolean;
  solutionOriginalFileName: string | null;
  solutionFileSize: number | null;
  hasSolution: boolean;
  downloadCount: number;
  ratingCount: number;
  averageDifficulty: number | null;
  mustDoCount: number;
  bookmarked: boolean;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface PaperQueryParams {
  universityId?: number;
  courseId?: number;
  semester?: number;
  subjectId?: number;
  examYear?: number;
  examType?: ExamType;
  difficulty?: Difficulty;
  frequentlyAsked?: boolean;
  teacherRecommended?: boolean;
  hasSolution?: boolean;
  q?: string;
  allUniversities?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface PaperRatingRequest {
  difficultyScore: number;
  mustDo: boolean;
  review?: string;
}

export interface PaperRatingResponse {
  id: number;
  paperId: number;
  userId: number;
  userName: string;
  difficultyScore: number;
  mustDo: boolean;
  review: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaperRatingSummary {
  paperId: number;
  totalRatings: number;
  averageDifficulty: number | null;
  mustDoCount: number;
  mustDoPercentage: number;
  myRating: PaperRatingResponse | null;
}

export interface BookmarkResponse {
  id: number;
  paperId: number;
  createdAt: string;
}

export type ReportReason =
  | 'BROKEN_PDF'
  | 'BLURRY_SCAN'
  | 'WRONG_SUBJECT'
  | 'WRONG_YEAR'
  | 'DUPLICATE'
  | 'INAPPROPRIATE'
  | 'OTHER';

export type ReportStatus = 'OPEN' | 'RESOLVED' | 'DISMISSED';

export interface CreateReportRequest {
  reason: ReportReason;
  description?: string;
}

export interface PaperReportResponse {
  id: number;
  paperId: number;
  paperTitle: string;
  universityId: number;
  universityName: string;
  reportedById: number;
  reportedByName: string;
  reason: ReportReason;
  description: string | null;
  status: ReportStatus;
  resolvedById: number | null;
  resolvedByName: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface PollOptionResponse {
  id: number;
  text: string;
  voteCount: number;
  percentage: number;
}

export interface PollResponse {
  id: number;
  question: string;
  open: boolean;
  closed: boolean;
  closesAt: string | null;
  universityId: number | null;
  universityName: string | null;
  subjectId: number | null;
  subjectName: string | null;
  paperId: number | null;
  paperTitle: string | null;
  createdById: number;
  createdByName: string;
  createdByRole: Role;
  totalVotes: number;
  myVotedOptionId: number | null;
  options: PollOptionResponse[];
  createdAt: string;
}

export interface CreatePollRequest {
  question: string;
  options: string[];
  universityId?: number | null;
  subjectId?: number | null;
  paperId?: number | null;
  closesAt?: string | null;
}

export interface PollQueryParams {
  universityId?: number;
  subjectId?: number;
  paperId?: number;
  openOnly?: boolean;
  q?: string;
  allUniversities?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

export interface CourseRequest {
  name: string;
  universityId?: number | null;
}

export interface SubjectRequest {
  name: string;
  semester: number;
  courseId: number;
}

export interface PaperRequest {
  title: string;
  examYear: number;
  subjectId: number;
  examType: ExamType;
  difficulty: Difficulty;
  frequentlyAsked: boolean;
  teacherRecommended: boolean;
  teacherNote?: string | null;
}

export interface PaperRecommendationRequest {
  teacherRecommended: boolean;
  teacherNote?: string | null;
}

export interface ResolveReportRequest {
  status: ReportStatus;
  resolutionNote?: string | null;
}

export interface ModerationReportQueryParams {
  status?: ReportStatus;
  universityId?: number;
  paperId?: number;
  page?: number;
  size?: number;
}



