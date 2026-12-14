import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Bookmark, ChevronLeft, ChevronRight } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { PaperCard } from '../components/PaperCard';
import { PaperDetailModal } from '../components/PaperDetailModal';
import { ApiError, bookmarkApi, paperApi } from '../lib/api';
import type { PageResponse, PaperResponse } from '../types/api';

const PAGE_SIZE = 12;

export function BookmarksPage() {
  const [page, setPage] = useState(0);
  const [bookmarksPage, setBookmarksPage] = useState<PageResponse<PaperResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activePaper, setActivePaper] = useState<PaperResponse | null>(null);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookmarkApi.list(page, PAGE_SIZE);
      setBookmarksPage(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load your saved bookmarks.',
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const handlePaperUpdated = useCallback(
    (updated: PaperResponse) => {
      if (!updated.bookmarked) {
        setActivePaper((curr) => (curr && curr.id === updated.id ? updated : curr));
        setBookmarksPage((curr) => {
          if (!curr) return curr;
          const remaining = curr.content.filter((item) => item.id !== updated.id);
          return {
            ...curr,
            content: remaining,
            totalElements: Math.max(0, curr.totalElements - 1),
          };
        });
        return;
      }

      setActivePaper((curr) => (curr && curr.id === updated.id ? updated : curr));
      setBookmarksPage((curr) =>
        curr
          ? {
              ...curr,
              content: curr.content.map((item) => (item.id === updated.id ? updated : item)),
            }
          : curr,
      );
    },
    [],
  );

  const handleQuickDownloaded = useCallback(
    (paperId: number) => {
      void paperApi
        .getById(paperId)
        .then(handlePaperUpdated)
        .catch(() => {
          // ignore silent refresh failure
        });
    },
    [handlePaperUpdated],
  );

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Bookmark className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Saved Bookmarks
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Quick-access papers saved for last-minute exam revision.
            </p>
          </div>
        </div>

        <Link
          to="/papers"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Browse More Papers
        </Link>
      </section>

      {error && <AlertBanner variant="error" message={error} />}

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : bookmarksPage && bookmarksPage.content.length > 0 ? (
        <>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {bookmarksPage.content.length}
            </strong>{' '}
            of{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {bookmarksPage.totalElements}
            </strong>{' '}
            saved papers
          </p>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarksPage.content.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                onSelect={setActivePaper}
                onDownloaded={handleQuickDownloaded}
                onPaperUpdated={handlePaperUpdated}
              />
            ))}
          </div>

          {bookmarksPage.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={bookmarksPage.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {bookmarksPage.page + 1} / {bookmarksPage.totalPages}
              </span>
              <button
                type="button"
                disabled={bookmarksPage.last}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Bookmark className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No bookmarked papers yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Tap the bookmark icon on any question paper in the library to save it here for exam
            week.
          </p>
          <Link
            to="/papers"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Explore Papers
          </Link>
        </div>
      )}

      {activePaper && (
        <PaperDetailModal
          paper={activePaper}
          onClose={() => setActivePaper(null)}
          onPaperUpdated={handlePaperUpdated}
        />
      )}
    </div>
  );
}
