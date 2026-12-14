import type { Difficulty, ExamType, ReportReason } from '../types/api';

const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  MID_SEM: 'Mid-Sem',
  END_SEM: 'End-Sem',
  INTERNAL: 'Internal',
  SUPPLEMENTARY: 'Supplementary',
  PRACTICAL: 'Practical',
  OTHER: 'Other',
};

const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  BROKEN_PDF: 'Broken / Corrupt PDF',
  BLURRY_SCAN: 'Blurry or Unreadable Scan',
  WRONG_SUBJECT: 'Wrong Subject / Course',
  WRONG_YEAR: 'Wrong Exam Year',
  DUPLICATE: 'Duplicate Paper',
  INAPPROPRIATE: 'Inappropriate Content',
  OTHER: 'Other Issue',
};

export function formatExamType(type: ExamType): string {
  return EXAM_TYPE_LABELS[type] ?? type;
}

export function formatDifficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTY_LABELS[difficulty] ?? difficulty;
}

export function formatReportReason(reason: ReportReason): string {
  return REPORT_REASON_LABELS[reason] ?? reason;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

