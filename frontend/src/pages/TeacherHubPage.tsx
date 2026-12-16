import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Building2,
  Download,
  FileCheck2,
  FileText,
  Flame,
  FolderKanban,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { CatalogManagerSection } from '../components/CatalogManagerSection';
import { EditPaperModal } from '../components/EditPaperModal';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  courseApi,
  paperApi,
  subjectApi,
  universityApi,
} from '../lib/api';
import { formatDifficultyLabel, formatExamType, formatFileSize } from '../lib/format';
import type {
  CourseResponse,
  Difficulty,
  ExamType,
  PaperResponse,
  SubjectResponse,
  UniversityResponse,
} from '../types/api';

const EXAM_TYPES: ExamType[] = [
  'MID_SEM',
  'END_SEM',
  'INTERNAL',
  'SUPPLEMENTARY',
  'PRACTICAL',
  'OTHER',
];

const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

export function TeacherHubPage() {
  const { user } = useAuth();
  const isPlatformAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'upload' | 'papers' | 'catalog'>('upload');
  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [selectedAdminUniversityId, setSelectedAdminUniversityId] = useState<string>('');

  const managedUniversityId = useMemo(() => {
    if (isPlatformAdmin) {
      return selectedAdminUniversityId ? Number(selectedAdminUniversityId) : null;
    }
    return user?.universityId ?? null;
  }, [isPlatformAdmin, selectedAdminUniversityId, user?.universityId]);

  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [subjects, setSubjects] = useState<SubjectResponse[]>([]);
  const [papers, setPapers] = useState<PaperResponse[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [manageSearch, setManageSearch] = useState('');

  // Upload form state
  const [title, setTitle] = useState('');
  const [uploadCourseId, setUploadCourseId] = useState('');
  const [uploadSemester, setUploadSemester] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examYear, setExamYear] = useState(String(new Date().getFullYear()));
  const [examType, setExamType] = useState<ExamType>('END_SEM');
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const [frequentlyAsked, setFrequentlyAsked] = useState(false);
  const [teacherRecommended, setTeacherRecommended] = useState(false);
  const [teacherNote, setTeacherNote] = useState('');
  const [paperFile, setPaperFile] = useState<File | null>(null);
  const [solutionFile, setSolutionFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadFieldErrors, setUploadFieldErrors] = useState<Record<string, string> | undefined>(
    undefined,
  );
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const [manageFeedback, setManageFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [busyPaperId, setBusyPaperId] = useState<number | null>(null);
  const [editingPaper, setEditingPaper] = useState<PaperResponse | null>(null);

  const stats = useMemo(() => {
    const totalDownloads = papers.reduce((sum, p) => sum + p.downloadCount, 0);
    const withSolutions = papers.filter((p) => p.hasSolution).length;
    const spotlighted = papers.filter((p) => p.teacherRecommended).length;
    return {
      totalPapers: papers.length,
      totalDownloads,
      withSolutions,
      spotlighted,
    };
  }, [papers]);

  const filteredManagedPapers = useMemo(() => {
    const q = manageSearch.trim().toLowerCase();
    if (!q) return papers;
    return papers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subjectName.toLowerCase().includes(q) ||
        p.courseName.toLowerCase().includes(q) ||
        String(p.examYear).includes(q),
    );
  }, [papers, manageSearch]);

  useEffect(() => {
    if (!isPlatformAdmin) return;
    let active = true;
    universityApi
      .getApproved()
      .then((data) => {
        if (!active) return;
        setUniversities(data);
        if (data.length > 0) {
          setSelectedAdminUniversityId((curr) => curr || String(data[0].id));
        }
      })
      .catch(() => {
        if (active) setUniversities([]);
      });
    return () => {
      active = false;
    };
  }, [isPlatformAdmin]);

  const loadManagedData = useCallback(async () => {
    if (!managedUniversityId) {
      setCourses([]);
      setSubjects([]);
      setPapers([]);
      return;
    }

    setLoadingData(true);
    try {
      const [courseList, subjectList, paperPage] = await Promise.all([
        courseApi.list({ universityId: managedUniversityId }),
        subjectApi.list({ universityId: managedUniversityId }),
        paperApi.list({
          universityId: managedUniversityId,
          size: 50,
          sort: 'createdAt,desc',
        }),
      ]);
      setCourses(courseList);
      setSubjects(subjectList);
      setPapers(paperPage.content);
    } catch {
      // individual actions report detailed errors
    } finally {
      setLoadingData(false);
    }
  }, [managedUniversityId]);

  useEffect(() => {
    void loadManagedData();
  }, [loadManagedData]);

  const filteredUploadSubjects = useMemo(() => {
    return subjects.filter((s) => {
      if (uploadCourseId && String(s.courseId) !== uploadCourseId) return false;
      if (uploadSemester && String(s.semester) !== uploadSemester) return false;
      return true;
    });
  }, [subjects, uploadCourseId, uploadSemester]);

  useEffect(() => {
    if (subjectId && !filteredUploadSubjects.some((s) => String(s.id) === subjectId)) {
      setSubjectId('');
    }
  }, [filteredUploadSubjects, subjectId]);

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadFieldErrors(undefined);
    setUploadSuccess(null);

    const chosenSubjectId =
      subjectId || (filteredUploadSubjects[0] ? String(filteredUploadSubjects[0].id) : '');

    if (!chosenSubjectId) {
      setUploadError('Please create or select a subject under Courses & Subjects first.');
      return;
    }
    if (!paperFile) {
      setUploadError('Please select a question paper PDF file to upload.');
      return;
    }

    setUploading(true);
    try {
      const created = await paperApi.createWithFile(
        {
          title: title.trim(),
          examYear: Number(examYear),
          subjectId: Number(chosenSubjectId),
          examType,
          difficulty,
          frequentlyAsked,
          teacherRecommended,
          teacherNote: teacherNote.trim() || null,
        },
        paperFile,
      );

      let solutionNote = '';
      if (solutionFile) {
        try {
          await paperApi.uploadSolution(created.id, solutionFile);
          solutionNote = ' along with its solution PDF';
        } catch (solErr) {
          const msg = solErr instanceof ApiError ? solErr.message : 'solution upload failed';
          solutionNote = ` (Note: paper uploaded, but ${msg})`;
        }
      }

      setTitle('');
      setFrequentlyAsked(false);
      setTeacherRecommended(false);
      setTeacherNote('');
      setPaperFile(null);
      setSolutionFile(null);
      setFileInputKey((k) => k + 1);
      setUploadSuccess(`"${created.title}" uploaded${solutionNote}!`);
      await loadManagedData();
    } catch (err) {
      if (err instanceof ApiError) {
        setUploadError(err.message);
        setUploadFieldErrors(err.fieldErrors);
      } else {
        setUploadError('Failed to upload paper.');
      }
    } finally {
      setUploading(false);
    }
  };

  const handleToggleRecommendation = async (paper: PaperResponse) => {
    setBusyPaperId(paper.id);
    setManageFeedback(null);
    try {
      const updated = await paperApi.updateRecommendation(paper.id, {
        teacherRecommended: !paper.teacherRecommended,
        teacherNote: paper.teacherNote,
      });
      setPapers((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      setManageFeedback({
        type: 'success',
        message: updated.teacherRecommended
          ? `"${updated.title}" pinned to Exam Prep Spotlight.`
          : `"${updated.title}" removed from Teacher Spotlight.`,
      });
    } catch (err) {
      setManageFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to update recommendation.',
      });
    } finally {
      setBusyPaperId(null);
    }
  };

  const handleReplaceFile = async (paperId: number, kind: 'paper' | 'solution', file: File) => {
    setBusyPaperId(paperId);
    setManageFeedback(null);
    try {
      const updated =
        kind === 'solution'
          ? await paperApi.uploadSolution(paperId, file)
          : await paperApi.uploadFile(paperId, file);
      setPapers((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      setManageFeedback({
        type: 'success',
        message:
          kind === 'solution' ? 'Solution PDF uploaded.' : 'Question paper PDF updated.',
      });
    } catch (err) {
      setManageFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to upload PDF.',
      });
    } finally {
      setBusyPaperId(null);
    }
  };

  const handleDeleteSolution = async (paper: PaperResponse) => {
    if (!window.confirm(`Remove the solution PDF from "${paper.title}"?`)) return;
    setBusyPaperId(paper.id);
    setManageFeedback(null);
    try {
      const updated = await paperApi.deleteSolution(paper.id);
      setPapers((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      setManageFeedback({ type: 'success', message: 'Solution PDF removed.' });
    } catch (err) {
      setManageFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to remove solution PDF.',
      });
    } finally {
      setBusyPaperId(null);
    }
  };

  const handleDeletePaper = async (paper: PaperResponse) => {
    if (!window.confirm(`Delete "${paper.title}" permanently?`)) return;
    setBusyPaperId(paper.id);
    setManageFeedback(null);
    try {
      await paperApi.remove(paper.id);
      setPapers((curr) => curr.filter((p) => p.id !== paper.id));
      setManageFeedback({ type: 'success', message: `"${paper.title}" deleted.` });
    } catch (err) {
      setManageFeedback({
        type: 'error',
        message: err instanceof ApiError ? err.message : 'Failed to delete paper.',
      });
    } finally {
      setBusyPaperId(null);
    }
  };

  const canEditOrDeletePaper = (paper: PaperResponse) => {
    if (!user) return false;
    if (user.role === 'ADMIN' || user.role === 'UNIVERSITY_ADMIN') return true;
    return paper.uploadedById === null || paper.uploadedById === user.id;
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <UploadCloud className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Teacher Hub
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isPlatformAdmin
                ? 'Manage courses, subjects, and papers for any approved university.'
                : `Managing catalog & papers for ${user?.universityName ?? 'your university'}.`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isPlatformAdmin && (
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-slate-400" />
              <select
                aria-label="Select university to manage"
                value={selectedAdminUniversityId}
                onChange={(e) => setSelectedAdminUniversityId(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Select university...</option>
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'upload'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Upload Paper
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('papers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'papers'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Manage Papers ({papers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'catalog'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <FolderKanban className="h-3.5 w-3.5" />
              Courses & Subjects
            </button>
          </div>
        </div>
      </section>

      {!managedUniversityId ? (
        <AlertBanner
          variant="info"
          message="Select an approved university above to manage its courses, subjects, and papers."
        />
      ) : activeTab === 'upload' ? (
        <section className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Upload Question Paper
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload a PDF (max 10 MB) and optionally attach its solution key right away.
              </p>
            </div>
            {subjects.length === 0 && !loadingData && (
              <button
                type="button"
                onClick={() => setActiveTab('catalog')}
                className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-300"
              >
                Need a subject? Create one first →
              </button>
            )}
          </div>

          <div className="space-y-4">
            {uploadSuccess && <AlertBanner variant="success" message={uploadSuccess} />}
            {uploadError && (
              <AlertBanner
                variant="error"
                message={uploadError}
                fieldErrors={uploadFieldErrors}
              />
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Paper title
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Data Structures End-Sem Regular 2024"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Filter by Course
                  </label>
                  <select
                    value={uploadCourseId}
                    onChange={(e) => setUploadCourseId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">All Courses</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Filter by Semester
                  </label>
                  <select
                    value={uploadSemester}
                    onChange={(e) => setUploadSemester(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="">All Semesters</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                      <option key={sem} value={sem}>
                        Semester {sem}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Subject *
                  </label>
                  <select
                    required
                    value={
                      subjectId ||
                      (filteredUploadSubjects[0] ? String(filteredUploadSubjects[0].id) : '')
                    }
                    onChange={(e) => setSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {filteredUploadSubjects.length === 0 ? (
                      <option value="">No subjects available</option>
                    ) : (
                      filteredUploadSubjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} (Sem {s.semester})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Exam year *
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
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Exam type *
                  </label>
                  <select
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as ExamType)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {EXAM_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {formatExamType(t)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Difficulty *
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
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={frequentlyAsked}
                    onChange={(e) => setFrequentlyAsked(e.target.checked)}
                    className="rounded text-rose-600"
                  />
                  <Flame className="h-3.5 w-3.5 text-rose-500" />
                  Frequently Asked
                </label>

                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={teacherRecommended}
                    onChange={(e) => setTeacherRecommended(e.target.checked)}
                    className="rounded text-amber-600"
                  />
                  <Award className="h-3.5 w-3.5 text-amber-500" />
                  Teacher Recommended (Spotlight)
                </label>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Exam prep note for students{' '}
                  <span className="font-normal text-slate-400">(optional, max 500 chars)</span>
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={teacherNote}
                  onChange={(e) => setTeacherNote(e.target.value)}
                  placeholder="Practice Section B carefully — similar numericals appear often."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div key={fileInputKey} className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Question Paper PDF *
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                    onChange={(e) => setPaperFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-500 dark:text-slate-300"
                  />
                  {paperFile && (
                    <p className="mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                      Selected: {paperFile.name} ({formatFileSize(paperFile.size)})
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/40">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Solution / Answer Key PDF{' '}
                    <span className="font-normal text-slate-400">(optional)</span>
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setSolutionFile(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-emerald-500 dark:text-slate-300"
                  />
                  {solutionFile && (
                    <p className="mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-400">
                      Selected: {solutionFile.name} ({formatFileSize(solutionFile.size)})
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
              >
                <UploadCloud className="h-4 w-4" />
                {uploading ? 'Uploading PDF...' : 'Upload Question Paper'}
              </button>
            </form>
          </div>
        </section>
      ) : activeTab === 'papers' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Total Papers</span>
                <FileText className="h-4 w-4 text-indigo-500" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                {stats.totalPapers}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Total Downloads</span>
                <Download className="h-4 w-4 text-sky-500" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                {stats.totalDownloads}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>With Solution PDF</span>
                <FileCheck2 className="h-4 w-4 text-emerald-500" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                {stats.withSolutions}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Spotlighted</span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
                {stats.spotlighted}
              </p>
            </div>
          </div>

          {manageFeedback && (
            <AlertBanner variant={manageFeedback.type} message={manageFeedback.message} />
          )}

          {loadingData ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                />
              ))}
            </div>
          ) : papers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
              <FileText className="mx-auto mb-2 h-8 w-8 text-slate-400" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                No papers uploaded for this university yet
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Upload First Paper
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={manageSearch}
                  onChange={(e) => setManageSearch(e.target.value)}
                  placeholder="Search your papers by title, subject, course, or year..."
                  className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {filteredManagedPapers.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                  No papers match “{manageSearch}”.
                </p>
              ) : (
                filteredManagedPapers.map((paper) => {
                const editable = canEditOrDeletePaper(paper);
                const isBusy = busyPaperId === paper.id;

                return (
                  <article
                    key={paper.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-bold text-slate-900 dark:text-white">
                          {paper.title}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {paper.examYear} • {formatExamType(paper.examType)}
                        </span>
                        {paper.teacherRecommended && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                            <Award className="h-3 w-3" />
                            Spotlight
                          </span>
                        )}
                        {paper.hasSolution && (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            <FileCheck2 className="h-3 w-3" />
                            Solution Attached
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {paper.subjectName} (Sem {paper.semester}) • {paper.courseName} •{' '}
                        {paper.hasFile
                          ? `Paper PDF: ${formatFileSize(paper.fileSize)}`
                          : 'No Question PDF'}{' '}
                        • {paper.downloadCount} downloads
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleRecommendation(paper)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                          paper.teacherRecommended
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <Award className="h-3.5 w-3.5" />
                        {paper.teacherRecommended ? 'Spotlighted' : 'Spotlight'}
                      </button>

                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <FileCheck2 className="h-3.5 w-3.5 text-emerald-600" />
                        {paper.hasSolution ? 'Replace Solution' : 'Add Solution'}
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          className="hidden"
                          disabled={isBusy}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleReplaceFile(paper.id, 'solution', f);
                            e.target.value = '';
                          }}
                        />
                      </label>

                      {paper.hasSolution && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteSolution(paper)}
                          className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          Remove Solution
                        </button>
                      )}

                      {editable && (
                        <>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                            <UploadCloud className="h-3.5 w-3.5 text-indigo-600" />
                            {paper.hasFile ? 'Replace PDF' : 'Upload PDF'}
                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              disabled={isBusy}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) void handleReplaceFile(paper.id, 'paper', f);
                                e.target.value = '';
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setEditingPaper(paper)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeletePaper(paper)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                            aria-label={`Delete ${paper.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })
              )}
            </div>
          )}
        </div>
      ) : (
        <CatalogManagerSection
          universityId={managedUniversityId}
          courses={courses}
          subjects={subjects}
          onChanged={loadManagedData}
        />
      )}

      {editingPaper && (
        <EditPaperModal
          paper={editingPaper}
          subjects={subjects}
          onClose={() => setEditingPaper(null)}
          onSaved={(updated) => {
            setPapers((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
            setEditingPaper(null);
            setManageFeedback({ type: 'success', message: `"${updated.title}" updated.` });
          }}
        />
      )}
    </div>
  );
}
