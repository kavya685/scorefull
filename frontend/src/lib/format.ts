import type { Difficulty, ExamType } from '../types/api';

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

export function formatExamType(type: ExamType): string {
  return EXAM_TYPE_LABELS[type] ?? type;
}

export function formatDifficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTY_LABELS[difficulty] ?? difficulty;
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
