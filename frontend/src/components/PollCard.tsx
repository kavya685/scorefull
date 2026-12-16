import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, pollApi } from '../lib/api';
import { formatShortDate } from '../lib/format';
import type { PollResponse } from '../types/api';

interface PollCardProps {
  poll: PollResponse;
  onUpdated: (poll: PollResponse) => void;
  onDeleted: (pollId: number) => void;
}

export function PollCard({ poll, onUpdated, onDeleted }: PollCardProps) {
  const { user } = useAuth();
  const [votingOptionId, setVotingOptionId] = useState<number | null>(null);
  const [managing, setManaging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canManage =
    user != null &&
    (user.role === 'ADMIN' ||
      poll.createdById === user.id ||
      (user.role === 'UNIVERSITY_ADMIN' &&
        user.universityId != null &&
        poll.universityId === user.universityId));

  const handleVote = async (optionId: number) => {
    if (!poll.open || votingOptionId !== null) return;
    setVotingOptionId(optionId);
    setError(null);
    try {
      const updated = await pollApi.vote(poll.id, optionId);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record vote.');
    } finally {
      setVotingOptionId(null);
    }
  };

  const handleClose = async () => {
    if (managing) return;
    setManaging(true);
    setError(null);
    try {
      const updated = await pollApi.close(poll.id);
      onUpdated(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to close poll.');
    } finally {
      setManaging(false);
    }
  };

  const handleDelete = async () => {
    if (managing) return;
    if (!window.confirm('Delete this poll permanently?')) return;
    setManaging(true);
    setError(null);
    try {
      await pollApi.remove(poll.id);
      onDeleted(poll.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete poll.');
      setManaging(false);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                poll.open
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              {poll.open ? 'Open' : 'Closed'}
            </span>

            {poll.universityName && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                <Building2 className="h-3 w-3" />
                {poll.universityName}
              </span>
            )}
            {poll.subjectName && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <BookOpen className="h-3 w-3" />
                {poll.subjectName}
              </span>
            )}
            {poll.paperTitle && poll.paperId && (
              <Link
                to={`/papers?paperId=${poll.paperId}`}
                className="inline-flex max-w-52 items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                title={`Open paper: ${poll.paperTitle}`}
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span className="truncate">{poll.paperTitle}</span>
              </Link>
            )}
          </div>

          {canManage && (
            <div className="flex items-center gap-1.5">
              {poll.open && (
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={managing}
                  title="Close poll"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Lock className="h-3 w-3" />
                  Close
                </button>
              )}
              <button
                type="button"
                onClick={handleDelete}
                disabled={managing}
                title="Delete poll"
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">{poll.question}</h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Asked by <span className="font-medium text-slate-700 dark:text-slate-300">{poll.createdByName}</span>{' '}
            ({poll.createdByRole === 'TEACHER' ? 'Teacher' : poll.createdByRole.toLowerCase()}) •{' '}
            {formatShortDate(poll.createdAt)}
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="space-y-2">
          {poll.options.map((option) => {
            const isSelected = poll.myVotedOptionId === option.id;
            const isBusy = votingOptionId === option.id;
            const width = Math.min(100, Math.max(0, option.percentage));

            return (
              <button
                key={option.id}
                type="button"
                disabled={!poll.open || votingOptionId !== null}
                onClick={() => handleVote(option.id)}
                className={`relative w-full overflow-hidden rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? 'border-indigo-500 ring-1 ring-indigo-500/40 dark:border-indigo-500'
                    : 'border-slate-200 hover:border-indigo-300 disabled:hover:border-slate-200 dark:border-slate-700 dark:hover:border-indigo-700'
                } ${!poll.open ? 'cursor-default' : ''}`}
              >
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                    isSelected
                      ? 'bg-indigo-100/90 dark:bg-indigo-950/70'
                      : 'bg-slate-100 dark:bg-slate-800/70'
                  }`}
                  style={{ width: `${width}%` }}
                />

                <div className="relative flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    {isSelected && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    )}
                    <span>{option.text}</span>
                  </span>

                  <span className="shrink-0 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {isBusy
                      ? 'Voting...'
                      : `${Math.round(option.percentage)}% (${option.voteCount})`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {poll.totalVotes} {poll.totalVotes === 1 ? 'vote' : 'votes'}
          {poll.open ? ' • Click an option to vote or switch' : ''}
        </span>
        {poll.closesAt && (
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {poll.open ? 'Closes' : 'Closed'} {formatShortDate(poll.closesAt)}
          </span>
        )}
      </div>
    </article>
  );
}
