import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Flag, ShieldCheck, UserCheck, Users, XCircle } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ReportModerationPanel } from '../components/ReportModerationPanel';
import { useAuth } from '../context/AuthContext';
import { ApiError, universityAdminApi } from '../lib/api';
import type { ApprovalStatus, UserResponse } from '../types/api';

const STATUS_BADGE: Record<ApprovalStatus, string> = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  APPROVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  REJECTED: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};

export function UniversityAdminPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'teachers' | 'reports'>('teachers');
  const [statusFilter, setStatusFilter] = useState<ApprovalStatus | ''>('PENDING');
  const [teachers, setTeachers] = useState<UserResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadTeachers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await universityAdminApi.getTeachers(statusFilter || undefined);
      setTeachers(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load university teachers.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    if (activeTab === 'teachers') {
      void loadTeachers();
    }
  }, [activeTab, loadTeachers]);

  const handleAction = async (teacher: UserResponse, action: 'approve' | 'reject') => {
    if (
      action === 'reject' &&
      teacher.status === 'APPROVED' &&
      !window.confirm(`Revoke teacher access for ${teacher.fullName}?`)
    ) {
      return;
    }

    setBusyId(teacher.id);
    setFeedback(null);
    setError(null);
    try {
      const updated =
        action === 'approve'
          ? await universityAdminApi.approveTeacher(teacher.id)
          : await universityAdminApi.rejectTeacher(teacher.id);
      setFeedback(
        `${updated.fullName} is now ${updated.status}.`,
      );
      await loadTeachers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update teacher status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              University Admin Console
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Manage teachers and moderate reported issues for{' '}
              <strong className="text-slate-900 dark:text-white">
                {user?.universityName ?? 'your university'}
              </strong>
              .
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('teachers')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'teachers'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Teachers
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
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

      {activeTab === 'teachers' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            {(['PENDING', 'APPROVED', 'REJECTED', ''] as const).map((status) => (
              <button
                key={status || 'ALL'}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === status
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {status || 'All Teachers'}
              </button>
            ))}
          </div>

          {feedback && <AlertBanner variant="success" message={feedback} />}
          {error && <AlertBanner variant="error" message={error} />}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : teachers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <UserCheck className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                No {statusFilter ? statusFilter.toLowerCase() : ''} teachers found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Teachers who sign up under your university appear here for verification.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {teachers.map((teacher) => (
                <div
                  key={teacher.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {teacher.fullName}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[teacher.status]}`}
                      >
                        {teacher.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{teacher.email}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {teacher.status !== 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busyId === teacher.id}
                        onClick={() => handleAction(teacher, 'approve')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                    )}

                    {teacher.status !== 'REJECTED' && (
                      <button
                        type="button"
                        disabled={busyId === teacher.id}
                        onClick={() => handleAction(teacher, 'reject')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {teacher.status === 'APPROVED' ? 'Revoke Access' : 'Reject'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <ReportModerationPanel />
      )}
    </div>
  );
}
