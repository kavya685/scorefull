import { Award, Eye, Flame, FileCheck2, Sparkles } from 'lucide-react';
import { formatExamType } from '../lib/format';
import type { PaperResponse } from '../types/api';

interface ExamPrepSpotlightProps {
  papers: PaperResponse[];
  loading: boolean;
  onSelectPaper: (paper: PaperResponse) => void;
}

export function ExamPrepSpotlight({
  papers,
  loading,
  onSelectPaper,
}: ExamPrepSpotlightProps) {
  if (loading) {
    return (
      <section className="rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-50 via-white to-amber-50/50 p-6 dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-amber-950/20">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="h-4 w-4 animate-pulse" />
          Loading Exam Prep Spotlight...
        </div>
      </section>
    );
  }

  if (papers.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/90 via-white to-amber-50/70 p-6 shadow-sm dark:border-indigo-900/60 dark:from-indigo-950/40 dark:via-slate-900 dark:to-amber-950/20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Exam Prep Spotlight
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              High-yield picks recommended by teachers and top student must-do votes
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {papers.map((paper) => (
          <div
            key={paper.id}
            className="flex flex-col justify-between rounded-2xl border border-white/80 bg-white/95 p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/95 dark:hover:border-indigo-700"
          >
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {paper.teacherRecommended && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Award className="h-3 w-3" />
                    Teacher Pick
                  </span>
                )}
                {paper.frequentlyAsked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                    <Flame className="h-3 w-3" />
                    High Yield
                  </span>
                )}
                {paper.hasSolution && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <FileCheck2 className="h-3 w-3" />
                    Solved
                  </span>
                )}
              </div>

              <div>
                <h3 className="line-clamp-2 font-semibold text-slate-900 dark:text-white">
                  {paper.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {paper.subjectName} • Sem {paper.semester} • {paper.examYear}{' '}
                  {formatExamType(paper.examType)}
                </p>
              </div>

              {paper.teacherNote && (
                <p className="line-clamp-2 rounded-xl border border-amber-200/70 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  “{paper.teacherNote}”
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {paper.mustDoCount} must-do • {paper.downloadCount} downloads
              </span>
              <button
                type="button"
                onClick={() => onSelectPaper(paper)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
