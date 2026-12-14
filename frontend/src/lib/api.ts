import type {
  ApiErrorResponse,
  BookmarkResponse,
  ChangePasswordRequest,
  CourseResponse,
  CreatePollRequest,
  CreateReportRequest,
  LoginRequest,
  LoginResponse,
  PageResponse,
  PaperQueryParams,
  PaperRatingRequest,
  PaperRatingResponse,
  PaperRatingSummary,
  PaperReportResponse,
  PaperResponse,
  PollQueryParams,
  PollResponse,
  SignupRequest,
  SubjectResponse,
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

function toQueryString(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export const courseApi = {
  list: (params: { universityId?: number; q?: string; allUniversities?: boolean } = {}) =>
    apiFetch<CourseResponse[]>(`/api/courses${toQueryString(params)}`),
};

export const subjectApi = {
  list: (
    params: {
      courseId?: number;
      universityId?: number;
      semester?: number;
      q?: string;
      allUniversities?: boolean;
    } = {},
  ) => apiFetch<SubjectResponse[]>(`/api/subjects${toQueryString(params)}`),
};

function extractFilenameFromDisposition(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = /filename="([^"]+)"|filename=([^;]+)/i.exec(header);
  return (plainMatch?.[1] || plainMatch?.[2] || fallback).trim();
}

export const paperApi = {
  list: (params: PaperQueryParams = {}) =>
    apiFetch<PageResponse<PaperResponse>>(
      `/api/papers${toQueryString({ ...params })}`,
    ),

  getById: (id: number) => apiFetch<PaperResponse>(`/api/papers/${id}`),

  fetchPdfBlob: async (
    id: number,
    kind: 'paper' | 'solution',
    fallbackName: string,
  ): Promise<{ blob: Blob; fileName: string }> => {
    const token = getStoredToken();
    const headers = new Headers();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const endpoint = kind === 'solution' ? `/api/papers/${id}/solution` : `/api/papers/${id}/file`;
    const response = await fetch(`${API_BASE}${endpoint}`, { headers });

    if (response.status === 401 && token && onUnauthorized) {
      onUnauthorized();
    }

    if (!response.ok) {
      let errorData: Partial<ApiErrorResponse> | null = null;
      try {
        errorData = (await response.json()) as Partial<ApiErrorResponse>;
      } catch {
        // ignore non-JSON error body
      }
      throw new ApiError(
        errorData?.message || errorData?.error || `Failed to load PDF (${response.status})`,
        response.status,
      );
    }

    const rawBlob = await response.blob();
    const pdfBlob =
      rawBlob.type === 'application/pdf'
        ? rawBlob
        : new Blob([rawBlob], { type: 'application/pdf' });
    const fileName = extractFilenameFromDisposition(
      response.headers.get('Content-Disposition'),
      fallbackName,
    );
    return { blob: pdfBlob, fileName };
  },
};

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const ratingApi = {
  getSummary: (paperId: number) =>
    apiFetch<PaperRatingSummary>(`/api/papers/${paperId}/ratings/summary`),

  list: (paperId: number, page = 0, size = 10) =>
    apiFetch<PageResponse<PaperRatingResponse>>(
      `/api/papers/${paperId}/ratings${toQueryString({ page, size, sort: 'updatedAt,desc' })}`,
    ),

  upsert: (paperId: number, payload: PaperRatingRequest) =>
    apiFetch<PaperRatingResponse>(`/api/papers/${paperId}/ratings`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteMine: (paperId: number) =>
    apiFetch<void>(`/api/papers/${paperId}/ratings/me`, {
      method: 'DELETE',
    }),
};

export const bookmarkApi = {
  list: (page = 0, size = 12) =>
    apiFetch<PageResponse<PaperResponse>>(
      `/api/bookmarks${toQueryString({ page, size })}`,
    ),

  add: (paperId: number) =>
    apiFetch<BookmarkResponse>(`/api/bookmarks/${paperId}`, {
      method: 'POST',
    }),

  remove: (paperId: number) =>
    apiFetch<void>(`/api/bookmarks/${paperId}`, {
      method: 'DELETE',
    }),
};

export const reportApi = {
  create: (paperId: number, payload: CreateReportRequest) =>
    apiFetch<PaperReportResponse>(`/api/papers/${paperId}/reports`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMine: (page = 0, size = 10) =>
    apiFetch<PageResponse<PaperReportResponse>>(
      `/api/reports/me${toQueryString({ page, size })}`,
    ),
};

export const pollApi = {
  list: (params: PollQueryParams = {}) =>
    apiFetch<PageResponse<PollResponse>>(`/api/polls${toQueryString({ ...params })}`),

  getById: (id: number) => apiFetch<PollResponse>(`/api/polls/${id}`),

  create: (payload: CreatePollRequest) =>
    apiFetch<PollResponse>('/api/polls', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  vote: (id: number, optionId: number) =>
    apiFetch<PollResponse>(`/api/polls/${id}/vote`, {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }),

  close: (id: number) =>
    apiFetch<PollResponse>(`/api/polls/${id}/close`, {
      method: 'PATCH',
    }),

  remove: (id: number) =>
    apiFetch<void>(`/api/polls/${id}`, {
      method: 'DELETE',
    }),
};


