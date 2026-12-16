import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  XCircle,
} from 'lucide-react';
import { ApiError, reportApi, universityApi } from '../lib/api';
import { formatReportReason, formatShortDate } from '../lib/format';
import type {
  PageResponse,
  PaperReportResponse,
  ReportStatus,
  UniversityResponse,
} from '../types/api';
import { AlertBanner } from './AlertBanner';

interface ReportModerationPanelProps {
  showUniversityFilter?: boolean;
}

const STATUS_BADGE: Record<ReportStatus, string> = {
  OPEN: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  DISMISSED: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

export function ReportModerationPanel({
  showUniversityFilter = false,
}: ReportModerationPanelProps) {
  const [statusFilter, setStatusFilter] = useState<ReportStatus | ''>('OPEN');
  const [universityId, setUniversityId] = useState<string>('');
  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [page, setPage] = useState(0);

  const [reportsPage, setReportsPage] = useState<PageResponse<PaperReportResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!showUniversityFilter) return;
    let active = true;
    universityApi
      .getApproved()
      .then((data) => {
        if (active) setUniversities(data);
      })
      .catch(() => {
        if (active) setUniversities([]);
      });
    return () => {
      active = false;
    };
  }, [showUniversityFilter]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await reportApi.listForModeration({
        status: statusFilter || undefined,
        universityId: universityId ? Number(universityId) : undefined,
        page,
        size: 10,
      });
      setReportsPage(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load reported issues.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, universityId, page]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleResolve = async (reportId: number, status: 'RESOLVED' | 'DISMISSED') => {
    setBusyId(reportId);
    setActionError(null);
    try {
      const note = notesById[reportId]?.trim() || undefined;
      await reportApi.resolve(reportId, {
        status,
        resolutionNote: note,
      });
      await loadReports();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to update report.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['OPEN', 'RESOLVED', 'DISMISSED', ''] as const).map((status) => (
            <button
              key={status || 'ALL'}
              type="button"
              onClick={() => {
                setStatusFilter(status);
                setPage(0);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {status || 'All'}
            </button>
          ))}
        </div>

        {showUniversityFilter && (
          <select
            aria-label="Filter reports by university"
            value={universityId}
            onChange={(e) => {
              setUniversityId(e.target.value);
              setPage(0);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">All Universities</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {error && <AlertBanner variant="error" message={error} />}
      {actionError && <AlertBanner variant="error" message={actionError} />}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : reportsPage && reportsPage.content.length > 0 ? (
        <>
          <div className="space-y-3">
            {reportsPage.content.map((rep) => (
              <article
                key={rep.id}
                className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/papers?paperId=${rep.paperId}`}
                        className="inline-flex items-center gap-1 font-bold text-slate-900 transition hover:text-indigo-600 hover:underline dark:text-white dark:hover:text-indigo-400"
                        title="Open paper preview"
                      >
                        {rep.paperTitle}
                        <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[rep.status]}`}
                      >
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rep.universityName} • Reported by{' '}
                      <strong className="text-slate-700 dark:text-slate-300">
                        {rep.reportedByName}
                      </strong>{' '}
                      on {formatShortDate(rep.createdAt)}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                    <Flag className="h-3.5 w-3.5" />
                    {formatReportReason(rep.reason)}
                  </span>
                </div>

                {rep.description && (
                  <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                    {rep.description}
                  </p>
                )}

                {rep.status === 'OPEN' ? (
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center dark:border-slate-800">
                    <input
                      type="text"
                      maxLength={500}
                      value={notesById[rep.id] ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder="Optional moderator note (e.g. Replaced blurry scan)..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() => handleResolve(rep.id, 'RESOLVED')}
                        className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-60"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === rep.id}
                        onClick={() => handleResolve(rep.id, 'DISMISSED')}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Dismiss
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    Handled by <strong>{rep.resolvedByName ?? 'Admin'}</strong>
                    {rep.resolvedAt ? ` on ${formatShortDate(rep.resolvedAt)}` : ''}
                    {rep.resolutionNote ? ` — "${rep.resolutionNote}"` : ''}
                  </p>
                )}
              </article>
            ))}
          </div>

          {reportsPage.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={reportsPage.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {reportsPage.page + 1} / {reportsPage.totalPages}
              </span>
              <button
                type="button"
                disabled={reportsPage.last}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Flag className="mx-auto mb-2 h-8 w-8 text-slate-400" />
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            No {statusFilter ? statusFilter.toLowerCase() : ''} reports found
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Everything looks clean here.
          </p>
        </div>
      )}
    </div>
  );
}
