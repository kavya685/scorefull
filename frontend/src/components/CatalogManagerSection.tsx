import { useState, type FormEvent } from 'react';
import { BookOpen, Check, FolderKanban, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ApiError, courseApi, subjectApi } from '../lib/api';
import type { CourseResponse, SubjectResponse } from '../types/api';
import { AlertBanner } from './AlertBanner';

interface CatalogManagerSectionProps {
  universityId: number;
  courses: CourseResponse[];
  subjects: SubjectResponse[];
  onChanged: () => Promise<void> | void;
}

export function CatalogManagerSection({
  universityId,
  courses,
  subjects,
  onChanged,
}: CatalogManagerSectionProps) {
  const [newCourseName, setNewCourseName] = useState('');
  const [creatingCourse, setCreatingCourse] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [editingCourseName, setEditingCourseName] = useState('');

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectCourseId, setNewSubjectCourseId] = useState<string>('');
  const [newSubjectSemester, setNewSubjectSemester] = useState<string>('1');
  const [creatingSubject, setCreatingSubject] = useState(false);

  const [editingSubjectId, setEditingSubjectId] = useState<number | null>(null);
  const [editingSubjectName, setEditingSubjectName] = useState('');
  const [editingSubjectSemester, setEditingSubjectSemester] = useState<string>('1');
  const [editingSubjectCourseId, setEditingSubjectCourseId] = useState<string>('');

  const [subjectCourseFilter, setSubjectCourseFilter] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    setCreatingCourse(true);
    setError(null);
    setFeedback(null);
    try {
      const created = await courseApi.create({
        name: newCourseName.trim(),
        universityId,
      });
      setNewCourseName('');
      setFeedback(`Course "${created.name}" created.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create course.');
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleSaveCourse = async (id: number) => {
    if (!editingCourseName.trim()) return;
    setError(null);
    setFeedback(null);
    try {
      const updated = await courseApi.update(id, {
        name: editingCourseName.trim(),
        universityId,
      });
      setEditingCourseId(null);
      setFeedback(`Course renamed to "${updated.name}".`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update course.');
    }
  };

  const handleDeleteCourse = async (course: CourseResponse) => {
    if (!window.confirm(`Delete course "${course.name}"?`)) return;
    setError(null);
    setFeedback(null);
    try {
      await courseApi.remove(course.id);
      setFeedback(`Course "${course.name}" deleted.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete course.');
    }
  };

  const handleCreateSubject = async (e: FormEvent) => {
    e.preventDefault();
    const targetCourseId = newSubjectCourseId || (courses[0] ? String(courses[0].id) : '');
    if (!newSubjectName.trim() || !targetCourseId) {
      setError('Create or select a course before adding a subject.');
      return;
    }

    setCreatingSubject(true);
    setError(null);
    setFeedback(null);
    try {
      const created = await subjectApi.create({
        name: newSubjectName.trim(),
        semester: Number(newSubjectSemester),
        courseId: Number(targetCourseId),
      });
      setNewSubjectName('');
      setFeedback(`Subject "${created.name}" (Sem ${created.semester}) added.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create subject.');
    } finally {
      setCreatingSubject(false);
    }
  };

  const handleSaveSubject = async (id: number) => {
    if (!editingSubjectName.trim() || !editingSubjectCourseId) return;
    setError(null);
    setFeedback(null);
    try {
      const updated = await subjectApi.update(id, {
        name: editingSubjectName.trim(),
        semester: Number(editingSubjectSemester),
        courseId: Number(editingSubjectCourseId),
      });
      setEditingSubjectId(null);
      setFeedback(`Subject "${updated.name}" updated.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update subject.');
    }
  };

  const handleDeleteSubject = async (subject: SubjectResponse) => {
    if (!window.confirm(`Delete subject "${subject.name}"?`)) return;
    setError(null);
    setFeedback(null);
    try {
      await subjectApi.remove(subject.id);
      setFeedback(`Subject "${subject.name}" deleted.`);
      await onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete subject.');
    }
  };

  const filteredSubjects = subjectCourseFilter
    ? subjects.filter((s) => String(s.courseId) === subjectCourseFilter)
    : subjects;

  return (
    <div className="space-y-4">
      {error && <AlertBanner variant="error" message={error} />}
      {feedback && <AlertBanner variant="success" message={feedback} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Courses ({courses.length})
            </h2>
          </div>

          <form onSubmit={handleCreateCourse} className="flex gap-2">
            <input
              type="text"
              required
              value={newCourseName}
              onChange={(e) => setNewCourseName(e.target.value)}
              placeholder="e.g. B.Tech Computer Engineering"
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={creatingCourse}
              className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          {courses.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No courses yet. Add your first degree/program above.
            </p>
          ) : (
            <div className="space-y-2">
              {courses.map((course) => (
                <div
                  key={course.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800"
                >
                  {editingCourseId === course.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingCourseName}
                        onChange={(e) => setEditingCourseName(e.target.value)}
                        className="flex-1 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveCourse(course.id)}
                        aria-label="Save course"
                        className="rounded-lg bg-emerald-600 p-1.5 text-white"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingCourseId(null)}
                        aria-label="Cancel course edit"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 dark:border-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {course.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseId(course.id);
                            setEditingCourseName(course.name);
                          }}
                          aria-label={`Edit ${course.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course)}
                          aria-label={`Delete ${course.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Subjects ({subjects.length})
              </h2>
            </div>

            <select
              aria-label="Filter subjects by course"
              value={subjectCourseFilter}
              onChange={(e) => setSubjectCourseFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleCreateSubject} className="grid gap-2 sm:grid-cols-12">
            <input
              type="text"
              required
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              placeholder="Subject name (e.g. Data Structures)"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 sm:col-span-5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <select
              aria-label="Course for new subject"
              value={newSubjectCourseId || (courses[0] ? String(courses[0].id) : '')}
              onChange={(e) => setNewSubjectCourseId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 sm:col-span-4 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {courses.length === 0 ? (
                <option value="">Create a course first</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>

            <select
              aria-label="Semester for new subject"
              value={newSubjectSemester}
              onChange={(e) => setNewSubjectSemester(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 sm:col-span-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Sem {sem}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={creatingSubject || courses.length === 0}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 sm:col-span-1"
              title="Add subject"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>

          {filteredSubjects.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              No subjects found. Add subjects under your courses so papers can be organized cleanly.
            </p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {filteredSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-800"
                >
                  {editingSubjectId === subject.id ? (
                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={editingSubjectName}
                        onChange={(e) => setEditingSubjectName(e.target.value)}
                        className="min-w-36 flex-1 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm text-slate-900 outline-none dark:bg-slate-800 dark:text-white"
                      />
                      <select
                        value={editingSubjectCourseId}
                        onChange={(e) => setEditingSubjectCourseId(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={editingSubjectSemester}
                        onChange={(e) => setEditingSubjectSemester(e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                          <option key={sem} value={sem}>
                            Sem {sem}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveSubject(subject.id)}
                        className="rounded-lg bg-emerald-600 p-1.5 text-white"
                        aria-label="Save subject"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingSubjectId(null)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 dark:border-slate-700"
                        aria-label="Cancel subject edit"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {subject.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {subject.courseName} • Semester {subject.semester}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubjectId(subject.id);
                            setEditingSubjectName(subject.name);
                            setEditingSubjectSemester(String(subject.semester));
                            setEditingSubjectCourseId(String(subject.courseId));
                          }}
                          aria-label={`Edit ${subject.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubject(subject)}
                          aria-label={`Delete ${subject.name}`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
