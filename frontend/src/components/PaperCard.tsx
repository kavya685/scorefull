import { useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Download,
  Eye,
  FileCheck2,
  Flame,
  Star,
} from 'lucide-react';
import { bookmarkApi, paperApi, triggerBlobDownload } from '../lib/api';
import { formatExamType, formatFileSize } from '../lib/format';
import type { PaperResponse } from '../types/api';
import { DifficultyMeter } from './DifficultyMeter';

interface PaperCardProps {
  paper: PaperResponse;
  onSelect: (paper: PaperResponse) => void;
  onDownloaded?: (paperId: number) => void;
  onPaperUpdated?: (paper: PaperResponse) => void;
}

export function PaperCard({
  paper,
  onSelect,
  onDownloaded,
  onPaperUpdated,
}: PaperCardProps) {
  const [downloading, setDownloading] = useState(false);
  const [togglingBookmark, setTogglingBookmark] = useState(false);

  const handleQuickDownload = async () => {
    if (!paper.hasFile || downloading) return;
    setDownloading(true);
    try {
      const { blob, fileName } = await paperApi.fetchPdfBlob(
        paper.id,
        'paper',
        paper.originalFileName || `paper-${paper.id}.pdf`,
      );
      triggerBlobDownload(blob, fileName);
      onDownloaded?.(paper.id);
    } catch {
      // Open detail modal so the user sees a clear inline error if download fails
      onSelect(paper);
    } finally {
      setDownloading(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (togglingBookmark) return;
    setTogglingBookmark(true);
    try {
      if (paper.bookmarked) {
        await bookmarkApi.remove(paper.id);
      } else {
        await bookmarkApi.add(paper.id);
      }
      onPaperUpdated?.({ ...paper, bookmarked: !paper.bookmarked });
    } catch {
      // ignore transient error
    } finally {
      setTogglingBookmark(false);
    }
  };

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {paper.examYear} • {formatExamType(paper.examType)}
            </span>
            {paper.teacherRecommended && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <Award className="h-3 w-3" />
                Teacher Pick
              </span>
            )}
            {paper.frequentlyAsked && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                <Flame className="h-3 w-3" />
                Frequently Asked
              </span>
            )}
            {paper.hasSolution && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                <FileCheck2 className="h-3 w-3" />
                Solution
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleBookmark}
            disabled={togglingBookmark}
            aria-label={paper.bookmarked ? 'Remove bookmark' : 'Bookmark paper'}
            title={paper.bookmarked ? 'Remove from Bookmarks' : 'Save to Bookmarks'}
            className={`shrink-0 rounded-lg border p-1.5 transition ${
              paper.bookmarked
                ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-400'
                : 'border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-700 dark:border-slate-700 dark:hover:text-slate-200'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${paper.bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => onSelect(paper)}
            className="text-left text-base font-bold text-slate-900 transition hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
          >
            {paper.title}
          </button>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span className="truncate">
              {paper.subjectName} (Sem {paper.semester}) • {paper.courseName}
            </span>
          </p>
          <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
            {paper.universityName}
          </p>
        </div>

        {paper.teacherNote && (
          <div className="rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <span className="font-semibold">Exam Tip: </span>
            {paper.teacherNote}
          </div>
        )}

        <div className="rounded-xl bg-slate-50/80 p-3 dark:bg-slate-800/50">
          <DifficultyMeter
            difficulty={paper.difficulty}
            averageDifficulty={paper.averageDifficulty}
            ratingCount={paper.ratingCount}
            compact
          />
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3.5 dark:border-slate-800">
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <Star className="h-3.5 w-3.5 text-amber-500" />
            {paper.mustDoCount} must-do
          </span>
          <span>
            {paper.downloadCount} downloads
            {paper.hasFile && paper.fileSize ? ` • ${formatFileSize(paper.fileSize)}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(paper)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview & Details
          </button>

          {paper.hasFile && (
            <button
              type="button"
              onClick={handleQuickDownload}
              disabled={downloading}
              title="Download question paper PDF"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading ? 'Saving...' : 'PDF'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
