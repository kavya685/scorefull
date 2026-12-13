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

