import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Flame, MessageSquareText, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, ratingApi } from '../lib/api';
import { formatShortDate } from '../lib/format';
import type { PaperRatingResponse, PaperRatingSummary } from '../types/api';
import { AlertBanner } from './AlertBanner';

interface PaperRatingsPanelProps {
  paperId: number;
  onRatingChanged?: () => void;
}

const SCORE_LABELS: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Moderate',
  4: 'Tough',
  5: 'Very Hard',
};

export function PaperRatingsPanel({ paperId, onRatingChanged }: PaperRatingsPanelProps) {
  const { user } = useAuth();
  const isStudent = user?.role === 'STUDENT';

  const [summary, setSummary] = useState<PaperRatingSummary | null>(null);
  const [reviews, setReviews] = useState<PaperRatingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [score, setScore] = useState<number>(3);
  const [mustDo, setMustDo] = useState<boolean>(false);
  const [review, setReview] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );

  const loadRatings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sum, list] = await Promise.all([
        ratingApi.getSummary(paperId),
        ratingApi.list(paperId, 0, 8),
      ]);
      setSummary(sum);
      setReviews(list.content);

      if (sum.myRating) {
        setScore(sum.myRating.difficultyScore);
        setMustDo(sum.myRating.mustDo);
        setReview(sum.myRating.review ?? '');
      } else {
        setScore(3);
        setMustDo(false);
        setReview('');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Could not load student ratings.');
      }
    } finally {
      setLoading(false);
    }
  }, [paperId]);

  useEffect(() => {
    void loadRatings();
  }, [loadRatings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await ratingApi.upsert(paperId, {
        difficultyScore: score,
        mustDo,
        review: review.trim() || undefined,
      });
      await loadRatings();
      onRatingChanged?.();
      setFeedback({ type: 'success', message: 'Your rating and exam tip were saved!' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to save rating.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMine = async () => {
    setDeleting(true);
    setFeedback(null);
    try {
      await ratingApi.deleteMine(paperId);
      await loadRatings();
      onRatingChanged?.();
      setFeedback({ type: 'success', message: 'Your rating was removed.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to remove rating.',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        Loading community ratings & exam tips...
      </div>
    );
  }

  if (error) {
    return <AlertBanner variant="error" message={error} />;
  }

  return (
    <div className="space-y-4">
      {summary && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400">
              Community Pulse
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {summary.totalRatings} {summary.totalRatings === 1 ? 'rating' : 'ratings'}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-slate-600 dark:text-slate-300">
              Avg Difficulty:{' '}
              <strong className="text-slate-900 dark:text-white">
                {summary.averageDifficulty != null
                  ? `${summary.averageDifficulty.toFixed(1)} / 5`
                  : '—'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" />
              {Math.round(summary.mustDoPercentage)}% say Must-Do
            </span>
          </div>
        </div>
      )}

      {isStudent && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wide uppercase text-indigo-700 dark:text-indigo-300">
              {summary?.myRating ? 'Update Your Rating' : 'Rate This Paper'}
            </h3>
            {summary?.myRating && (
              <button
                type="button"
                onClick={handleDeleteMine}
                disabled={deleting}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline disabled:opacity-50 dark:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
                {deleting ? 'Removing...' : 'Remove'}
              </button>
            )}
          </div>

          {feedback && <AlertBanner variant={feedback.type} message={feedback.message} />}

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Difficulty (1–5)
              </span>
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                {score} • {SCORE_LABELS[score]}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setScore(val)}
                  className={`rounded-lg border py-1.5 text-xs font-semibold transition ${
                    score === val
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMustDo((prev) => !prev)}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              mustDo
                ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              <Star className={`h-3.5 w-3.5 ${mustDo ? 'fill-amber-500 text-amber-500' : ''}`} />
              Mark as Must-Do before exams
            </span>
            <span>{mustDo ? 'Yes' : 'No'}</span>
          </button>

          <div>
            <textarea
              rows={2}
              maxLength={500}
              value={review}
              onChange={(e) => setReview(e.target.value)}
              placeholder="Share a quick exam tip for peers (optional, max 500 chars)..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : summary?.myRating
                ? 'Update Rating'
                : 'Submit Rating'}
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide uppercase text-slate-500 dark:text-slate-400">
          <MessageSquareText className="h-3.5 w-3.5" />
          Student Tips & Reviews
        </h3>

        {reviews.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No student reviews yet. {isStudent ? 'Be the first to rate this paper!' : ''}
          </p>
        ) : (
          <div className="space-y-2">
            {reviews.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {item.userName}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {item.difficultyScore}/5
                    </span>
                    {item.mustDo && (
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Must-Do
                      </span>
                    )}
                  </div>
                </div>
                {item.review && (
                  <p className="mt-1.5 text-slate-600 dark:text-slate-300">{item.review}</p>
                )}
                <p className="mt-1 text-[10px] text-slate-400">
                  {formatShortDate(item.updatedAt || item.createdAt)}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
