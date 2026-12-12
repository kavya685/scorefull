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
