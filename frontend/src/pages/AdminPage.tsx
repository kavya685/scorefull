import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Flag,
  ShieldAlert,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ReportModerationPanel } from '../components/ReportModerationPanel';
import { adminApi, ApiError } from '../lib/api';
import { formatShortDate } from '../lib/format';
import type { ApprovalStatus, UniversityResponse, UserResponse } from '../types/api';

const STATUS_BADGE: Record<ApprovalStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  APPROVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<'universities' | 'teachers' | 'reports'>(
    'universities',
  );

  const [uniStatusFilter, setUniStatusFilter] = useState<ApprovalStatus | ''>('PENDING');
  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [loadingUnis, setLoadingUnis] = useState(true);

  const [pendingTeachers, setPendingTeachers] = useState<UserResponse[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(true);

  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadUniversities = useCallback(async () => {
    setLoadingUnis(true);
    setError(null);
    try {
      const data = await adminApi.getUniversities(uniStatusFilter || undefined);
      setUniversities(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load universities.');
    } finally {
      setLoadingUnis(false);
    }
  }, [uniStatusFilter]);

  const loadPendingTeachers = useCallback(async () => {
    setLoadingTeachers(true);
    setError(null);
    try {
      const data = await adminApi.getPendingTeachers();
      setPendingTeachers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load pending teachers.');
    } finally {
      setLoadingTeachers(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'universities') {
      void loadUniversities();
    } else if (activeTab === 'teachers') {
      void loadPendingTeachers();
    }
  }, [activeTab, loadUniversities, loadPendingTeachers]);

  const handleUniversityAction = async (
    uni: UniversityResponse,
    action: 'approve' | 'reject',
  ) => {
    setBusyKey(`uni-${uni.id}`);
    setError(null);
    setFeedback(null);
    try {
      const updated =
        action === 'approve'
          ? await adminApi.approveUniversity(uni.id)
          : await adminApi.rejectUniversity(uni.id);
      setFeedback(`${updated.name} is now ${updated.status}.`);
      await loadUniversities();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update university.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleTeacherAction = async (teacher: UserResponse, action: 'approve' | 'reject') => {
    setBusyKey(`teacher-${teacher.id}`);
    setError(null);
    setFeedback(null);
    try {
      const updated =
        action === 'approve'
          ? await adminApi.approveTeacher(teacher.id)
          : await adminApi.rejectTeacher(teacher.id);
      setFeedback(`${updated.fullName} is now ${updated.status}.`);
      await loadPendingTeachers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update teacher.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white">
            <ShieldAlert className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Platform Admin Console
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Approve universities, verify pending teachers, and moderate reports across ScoreFull.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab('universities');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'universities'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Universities
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('teachers');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'teachers'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Pending Teachers
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('reports');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'reports'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            Reported Issues
          </button>
        </div>
      </section>

      {feedback && <AlertBanner variant="success" message={feedback} />}
      {error && <AlertBanner variant="error" message={error} />}

      {activeTab === 'universities' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((status) => (
              <button
                key={status || 'ALL'}
                type="button"
                onClick={() => setUniStatusFilter(status)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  uniStatusFilter === status
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {status || 'All Universities'}
              </button>
            ))}
          </div>

          {loadingUnis ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : universities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <Building2 className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                No {uniStatusFilter ? uniStatusFilter.toLowerCase() : ''} universities found
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {universities.map((uni) => (
                <div
                  key={uni.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-slate-900 dark:text-white">
                        {uni.name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[uni.status]}`}
                      >
                        {uni.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {uni.city} • Contact: {uni.contact} • Registered{' '}
                      {formatShortDate(uni.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {uni.status !== 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busyKey === `uni-${uni.id}`}
                        onClick={() => handleUniversityAction(uni, 'approve')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}

                    {uni.status !== 'REJECTED' && (
                      <button
                        type="button"
                        disabled={busyKey === `uni-${uni.id}`}
                        onClick={() => handleUniversityAction(uni, 'reject')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'teachers' && (
        <div className="space-y-3">
          {loadingTeachers ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : pendingTeachers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <UserCheck className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                No pending teachers across the platform
              </p>
            </div>
          ) : (
            pendingTeachers.map((teacher) => (
              <div
                key={teacher.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      {teacher.fullName}
                    </span>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      {teacher.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {teacher.email} • {teacher.universityName ?? 'No university'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey === `teacher-${teacher.id}`}
                    onClick={() => handleTeacherAction(teacher, 'approve')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `teacher-${teacher.id}`}
                    onClick={() => handleTeacherAction(teacher, 'reject')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'reports' && <ReportModerationPanel showUniversityFilter />}
    </div>
  );
}
