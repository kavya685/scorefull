import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Flag, X } from 'lucide-react';
import { ApiError, reportApi } from '../lib/api';
import { formatReportReason } from '../lib/format';
import type { PaperReportResponse, ReportReason } from '../types/api';
import { AlertBanner } from './AlertBanner';

interface ReportIssueModalProps {
  paperId: number;
  paperTitle: string;
  onClose: () => void;
}

const REASONS: ReportReason[] = [
  'BROKEN_PDF',
  'BLURRY_SCAN',
  'WRONG_SUBJECT',
  'WRONG_YEAR',
  'DUPLICATE',
  'INAPPROPRIATE',
  'OTHER',
];

export function ReportIssueModal({ paperId, paperTitle, onClose }: ReportIssueModalProps) {
  const [reason, setReason] = useState<ReportReason>('BROKEN_PDF');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdReport, setCreatedReport] = useState<PaperReportResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const report = await reportApi.create(paperId, {
        reason,
        description: description.trim() || undefined,
      });
      setCreatedReport(report);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
              <Flag className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Report Paper Issue
              </h3>
              <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                {paperTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdReport ? (
          <div className="space-y-4">
            <AlertBanner
              variant="success"
              title="Report submitted"
              message={`Moderators for ${createdReport.universityName} can now review "${formatReportReason(createdReport.reason)}".`}
            />
            <div className="flex items-center justify-end gap-2">
              <Link
                to="/profile#my-reports"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View My Reports
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <AlertBanner variant="error" message={error} />}

            <div>
              <label
                htmlFor="report-reason"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                What’s wrong with this paper?
              </label>
              <select
                id="report-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {REASONS.map((r) => (
                  <option key={r} value={r}>
                    {formatReportReason(r)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="report-description"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Details <span className="font-normal text-slate-400">(optional, max 500 chars)</span>
              </label>
              <textarea
                id="report-description"
                rows={3}
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Page 2 is unreadable / actually belongs to Semester 5..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Report'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
