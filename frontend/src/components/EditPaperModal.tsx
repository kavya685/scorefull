import { useState, type FormEvent } from 'react';
import { Save, X } from 'lucide-react';
import { ApiError, paperApi } from '../lib/api';
import { formatDifficultyLabel, formatExamType } from '../lib/format';
import type {
  Difficulty,
  ExamType,
  PaperResponse,
  SubjectResponse,
} from '../types/api';
import { AlertBanner } from './AlertBanner';

interface EditPaperModalProps {
  paper: PaperResponse;
  subjects: SubjectResponse[];
  onClose: () => void;
  onSaved: (updated: PaperResponse) => void;
}

const EXAM_TYPES: ExamType[] = [
  'MID_SEM',
  'END_SEM',
  'INTERNAL',
  'SUPPLEMENTARY',
  'PRACTICAL',
  'OTHER',
];

const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

export function EditPaperModal({
  paper,
  subjects,
  onClose,
  onSaved,
}: EditPaperModalProps) {
  const [title, setTitle] = useState(paper.title);
  const [examYear, setExamYear] = useState(String(paper.examYear));
  const [subjectId, setSubjectId] = useState(String(paper.subjectId));
  const [examType, setExamType] = useState<ExamType>(paper.examType);
  const [difficulty, setDifficulty] = useState<Difficulty>(paper.difficulty ?? 'MEDIUM');
  const [frequentlyAsked, setFrequentlyAsked] = useState(paper.frequentlyAsked);
  const [teacherRecommended, setTeacherRecommended] = useState(paper.teacherRecommended);
  const [teacherNote, setTeacherNote] = useState(paper.teacherNote ?? '');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | undefined>(undefined);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setFieldErrors(undefined);

    try {
      const updated = await paperApi.update(paper.id, {
        title: title.trim(),
        examYear: Number(examYear),
        subjectId: Number(subjectId),
        examType,
        difficulty,
        frequentlyAsked,
        teacherRecommended,
        teacherNote: teacherNote.trim() || null,
      });
      onSaved(updated);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setError('Failed to update paper metadata.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Edit Question Paper
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit paper modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error" message={error} fieldErrors={fieldErrors} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Paper title
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Subject
              </label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.courseName}, Sem {s.semester})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Exam year
              </label>
              <input
                type="number"
                required
                min={1990}
                max={2100}
                value={examYear}
                onChange={(e) => setExamYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Exam type
              </label>
              <select
                value={examType}
                onChange={(e) => setExamType(e.target.value as ExamType)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {EXAM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {formatExamType(type)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {formatDifficultyLabel(d)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={frequentlyAsked}
                onChange={(e) => setFrequentlyAsked(e.target.checked)}
                className="rounded text-indigo-600"
              />
              Frequently Asked
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={teacherRecommended}
                onChange={(e) => setTeacherRecommended(e.target.checked)}
                className="rounded text-indigo-600"
              />
              Teacher Recommended (Spotlight)
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Teacher exam note <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={teacherNote}
              onChange={(e) => setTeacherNote(e.target.value)}
              placeholder="Focus on Q3 and Q5 for unit 4 revision..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
