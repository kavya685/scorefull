import { useEffect, useState, type FormEvent } from 'react';
import { BarChart3, Plus, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, pollApi, subjectApi, universityApi } from '../lib/api';
import type { PollResponse, SubjectResponse, UniversityResponse } from '../types/api';
import { AlertBanner } from './AlertBanner';

interface CreatePollModalProps {
  initialPaperId?: number | null;
  initialPaperTitle?: string | null;
  onClose: () => void;
  onCreated: (poll: PollResponse) => void;
}

export function CreatePollModal({
  initialPaperId,
  initialPaperTitle,
  onClose,
  onCreated,
}: CreatePollModalProps) {
  const { user } = useAuth();

  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [universityId, setUniversityId] = useState<string>(
    user?.universityId ? String(user.universityId) : '',
  );
  const [subjectId, setSubjectId] = useState<string>('');
  const [closesAtLocal, setClosesAtLocal] = useState<string>('');

  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [subjects, setSubjects] = useState<SubjectResponse[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | undefined>(undefined);

  useEffect(() => {
    let active = true;
    universityApi
      .getApproved()
      .then((data) => {
        if (active) setUniversities(data);
      })
      .catch(() => {
        if (active) setUniversities([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialPaperId) return;
    let active = true;
    subjectApi
      .list({
        universityId: universityId ? Number(universityId) : undefined,
        allUniversities: !universityId,
      })
      .then((data) => {
        if (!active) return;
        setSubjects(data);
        if (subjectId && !data.some((s) => String(s.id) === subjectId)) {
          setSubjectId('');
        }
      })
      .catch(() => {
        if (active) setSubjects([]);
      });
    return () => {
      active = false;
    };
  }, [universityId, initialPaperId, subjectId]);

  const handleOptionChange = (index: number, value: string) => {
    setOptions((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const addOption = () => {
    if (options.length < 6) {
      setOptions((prev) => [...prev, '']);
    }
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions((prev) => prev.filter((_, idx) => idx !== index));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors(undefined);

    const cleanedOptions = options.map((opt) => opt.trim()).filter(Boolean);
    if (cleanedOptions.length < 2) {
      setError('Please enter at least 2 non-empty poll options.');
      return;
    }

    let closesAtIso: string | null = null;
    if (closesAtLocal) {
      const parsed = new Date(closesAtLocal);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setError('Closing date & time must be in the future.');
        return;
      }
      closesAtIso = parsed.toISOString();
    }

    setSubmitting(true);
    try {
      const created = await pollApi.create({
        question: question.trim(),
        options: cleanedOptions,
        paperId: initialPaperId ?? null,
        subjectId: !initialPaperId && subjectId ? Number(subjectId) : null,
        universityId: !initialPaperId && universityId ? Number(universityId) : null,
        closesAt: closesAtIso,
      });
      onCreated(created);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setError('Failed to create poll.');
      }
    } finally {
      setSubmitting(false);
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
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Create a Campus Poll
              </h2>
              {initialPaperTitle && (
                <p className="line-clamp-1 text-xs text-indigo-600 dark:text-indigo-400">
                  Linked to paper: {initialPaperTitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close create poll modal"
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
            <label
              htmlFor="poll-question"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Question
            </label>
            <input
              id="poll-question"
              type="text"
              required
              maxLength={300}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Which unit felt toughest in the 2024 End-Sem?"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Options (2–6)
              </span>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Option
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={opt}
                  onChange={(e) => handleOptionChange(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    aria-label={`Remove option ${idx + 1}`}
                    className="rounded-xl border border-slate-200 p-2 text-slate-400 hover:text-rose-600 dark:border-slate-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {!initialPaperId && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="poll-university"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  University scope
                </label>
                <select
                  id="poll-university"
                  value={universityId}
                  onChange={(e) => {
                    setUniversityId(e.target.value);
                    setSubjectId('');
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Platform-wide / Default</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="poll-subject"
                  className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
                >
                  Subject <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <select
                  id="poll-subject"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">General university poll</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} (Sem {s.semester})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="poll-closes-at"
              className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Auto-close date/time <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="poll-closes-at"
              type="datetime-local"
              value={closesAtLocal}
              onChange={(e) => setClosesAtLocal(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
