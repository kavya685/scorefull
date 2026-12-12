import type {
  ApiErrorResponse,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  SignupRequest,
  UniversityRegistrationRequest,
  UniversityRegistrationResponse,
  UniversityResponse,
  UpdateProfileRequest,
  UserResponse,
} from '../types/api';

const TOKEN_KEY = 'scorefull-token';
const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && token && onUnauthorized) {
    onUnauthorized();
  }

  if (!response.ok) {
    let errorData: Partial<ApiErrorResponse> | null = null;
    try {
      errorData = (await response.json()) as Partial<ApiErrorResponse>;
    } catch {
      // Response had no JSON body
    }

    const message =
      errorData?.message ||
      errorData?.error ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, errorData?.fieldErrors);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const authApi = {
  login: (payload: LoginRequest) =>
    apiFetch<LoginResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  signup: (payload: SignupRequest) =>
    apiFetch<UserResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const userApi = {
  getMe: () => apiFetch<UserResponse>('/api/users/me'),

  updateProfile: (payload: UpdateProfileRequest) =>
    apiFetch<UserResponse>('/api/users/me/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  changePassword: (payload: ChangePasswordRequest) =>
    apiFetch<void>('/api/users/me/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const universityApi = {
  getApproved: () => apiFetch<UniversityResponse[]>('/api/universities'),

  register: (payload: UniversityRegistrationRequest) =>
    apiFetch<UniversityRegistrationResponse>('/api/universities/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
