import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bookmark,
  Building2,
  Check,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Flag,
  Flame,
  GraduationCap,
  Share2,
  Star,
  User,
  X,
} from 'lucide-react';
import { ApiError, bookmarkApi, paperApi, triggerBlobDownload } from '../lib/api';
import { formatExamType, formatFileSize } from '../lib/format';
import type { PaperResponse } from '../types/api';
import { AlertBanner } from './AlertBanner';
import { DifficultyMeter } from './DifficultyMeter';
import { PaperRatingsPanel } from './PaperRatingsPanel';
import { ReportIssueModal } from './ReportIssueModal';

interface PaperDetailModalProps {
  paper: PaperResponse;
  onClose: () => void;
  onPaperUpdated?: (paper: PaperResponse) => void;
}

type PdfTab = 'paper' | 'solution';

export function PaperDetailModal({
  paper,
  onClose,
  onPaperUpdated,
}: PaperDetailModalProps) {
  const [activeTab, setActiveTab] = useState<PdfTab>(
    paper.hasFile ? 'paper' : paper.hasSolution ? 'solution' : 'paper',
  );
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [pdfFileName, setPdfFileName] = useState<string>('document.pdf');
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [togglingBookmark, setTogglingBookmark] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/papers?paperId=${paper.id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // clipboard unavailable in insecure context
    }
  };

  const hasSelectedFile = activeTab === 'paper' ? paper.hasFile : paper.hasSolution;

  const refreshPaper = () => {
    if (!onPaperUpdated) return;
    void paperApi
      .getById(paper.id)
      .then(onPaperUpdated)
      .catch(() => {
        // ignore silent refresh failure
      });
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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    if (!hasSelectedFile) {
      setPdfUrl(null);
      setPdfBlob(null);
      setPdfError(null);
      setLoadingPdf(false);
      return;
    }

    const fallbackName =
      activeTab === 'solution'
        ? paper.solutionOriginalFileName || `paper-${paper.id}-solution.pdf`
        : paper.originalFileName || `paper-${paper.id}.pdf`;

    setLoadingPdf(true);
    setPdfError(null);

    paperApi
      .fetchPdfBlob(paper.id, activeTab, fallbackName)
      .then(({ blob, fileName }) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfBlob(blob);
        setPdfFileName(fileName);
        setPdfUrl(objectUrl);

        if (activeTab === 'paper' && onPaperUpdated) {
          void paperApi
            .getById(paper.id)
            .then((fresh) => {
              if (active) onPaperUpdated(fresh);
            })
            .catch(() => {
              // ignore silent refresh failure
            });
        }
      })
      .catch((err) => {
        if (!active) return;
        setPdfUrl(null);
        setPdfBlob(null);
        if (err instanceof ApiError) {
          setPdfError(err.message);
        } else {
          setPdfError('Failed to load PDF preview.');
        }
      })
      .finally(() => {
        if (active) setLoadingPdf(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
    // Only re-fetch when paper.id, activeTab, or file availability changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper.id, activeTab, hasSelectedFile]);

  const handleDownload = () => {
    if (pdfBlob) {
      triggerBlobDownload(pdfBlob, pdfFileName);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paper-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {paper.examYear} • {formatExamType(paper.examType)}
              </span>
              {paper.teacherRecommended && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  <Award className="h-3 w-3" />
                  Teacher Recommended
                </span>
              )}
              {paper.frequentlyAsked && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                  <Flame className="h-3 w-3" />
                  Frequently Asked
                </span>
              )}
            </div>
            <h2 id="paper-modal-title" className="text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
              {paper.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close paper details"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid flex-1 overflow-y-auto lg:grid-cols-12">
          <aside className="space-y-4 border-b border-slate-200 p-6 lg:col-span-4 lg:border-r lg:border-b-0 dark:border-slate-800">
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>{paper.universityName}</span>
              </div>
              <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <span>
                  {paper.courseName} • Semester {paper.semester} •{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {paper.subjectName}
                  </strong>
                </span>
              </div>
              {paper.uploadedByName && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  Uploaded by {paper.uploadedByName}
                </div>
              )}
            </div>

            {paper.teacherNote && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <p className="mb-1 text-xs font-bold tracking-wide uppercase text-amber-700 dark:text-amber-400">
                  Teacher Exam Note
                </p>
                <p>{paper.teacherNote}</p>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <DifficultyMeter
                difficulty={paper.difficulty}
                averageDifficulty={paper.averageDifficulty}
                ratingCount={paper.ratingCount}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  {paper.downloadCount}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Downloads</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="inline-flex items-center justify-center gap-1 text-lg font-bold text-slate-900 dark:text-white">
                  <Star className="h-4 w-4 text-amber-500" />
                  {paper.mustDoCount}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Must-Do Votes</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleBookmark}
                disabled={togglingBookmark}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  paper.bookmarked
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${paper.bookmarked ? 'fill-current' : ''}`} />
                {paper.bookmarked ? 'Bookmarked' : 'Bookmark'}
              </button>

              <Link
                to={`/polls?paperId=${paper.id}&paperTitle=${encodeURIComponent(paper.title)}`}
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <BarChart3 className="h-3.5 w-3.5" />
                Polls
              </Link>

              <button
                type="button"
                onClick={handleCopyShareLink}
                title="Copy direct link to this paper"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Share
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/60"
              >
                <Flag className="h-3.5 w-3.5" />
                Report
              </button>
            </div>

            <PaperRatingsPanel paperId={paper.id} onRatingChanged={refreshPaper} />
          </aside>

          <section className="flex min-h-[480px] flex-col bg-slate-100/80 lg:col-span-8 dark:bg-slate-950/60">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('paper')}
                  disabled={!paper.hasFile}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'paper'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" />
                  Question Paper
                  {paper.fileSize ? ` (${formatFileSize(paper.fileSize)})` : ''}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('solution')}
                  disabled={!paper.hasSolution}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    activeTab === 'solution'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                  }`}
                >
                  <FileCheck2 className="h-3.5 w-3.5" />
                  {paper.hasSolution
                    ? `Solution (${formatFileSize(paper.solutionFileSize)})`
                    : 'No Solution Yet'}
                </button>
              </div>

              {pdfUrl && (
                <div className="flex items-center gap-2">
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    New Tab
                  </a>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-1 items-center justify-center p-4">
              {!hasSelectedFile ? (
                <div className="max-w-sm space-y-2 text-center">
                  <FileText className="mx-auto h-10 w-10 text-slate-400" />
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    No PDF attached yet
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    A teacher or admin hasn’t uploaded a file for this tab yet.
                  </p>
                </div>
              ) : loadingPdf ? (
                <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                  Loading PDF preview...
                </div>
              ) : pdfError ? (
                <div className="max-w-md">
                  <AlertBanner variant="error" message={pdfError} />
                </div>
              ) : pdfUrl ? (
                <iframe
                  src={pdfUrl}
                  title={pdfFileName}
                  className="h-[520px] w-full rounded-2xl border border-slate-200 bg-white shadow-inner lg:h-full lg:min-h-[540px] dark:border-slate-800"
                />
              ) : null}
            </div>
          </section>
        </div>
      </div>

      {showReportModal && (
        <ReportIssueModal
          paperId={paper.id}
          paperTitle={paper.title}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
