import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Flame,
  Globe,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ExamPrepSpotlight } from '../components/ExamPrepSpotlight';
import { PaperCard } from '../components/PaperCard';
import { PaperDetailModal } from '../components/PaperDetailModal';
import { useAuth } from '../context/AuthContext';
import {
  ApiError,
  courseApi,
  paperApi,
  subjectApi,
  universityApi,
} from '../lib/api';
import { formatDifficultyLabel, formatExamType } from '../lib/format';
import type {
  CourseResponse,
  Difficulty,
  ExamType,
  PageResponse,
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

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: 'Newest First' },
  { value: 'mustDoCount,desc', label: 'Most Must-Do Votes' },
  { value: 'downloadCount,desc', label: 'Most Downloaded' },
  { value: 'examYear,desc', label: 'Latest Exam Year' },
  { value: 'averageDifficulty,desc', label: 'Hardest Peer Rated' },
  { value: 'averageDifficulty,asc', label: 'Easiest Peer Rated' },
];

const PAGE_SIZE = 12;

export function PapersPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const deepLinkedPaperId = searchParams.get('paperId');

  const [allUniversities, setAllUniversities] = useState<boolean>(
    () => !user?.universityId,
  );
  const [selectedUniversityId, setSelectedUniversityId] = useState<string>('');
  const [courseId, setCourseId] = useState<string>('');
  const [semester, setSemester] = useState<string>('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [examYear, setExamYear] = useState<string>('');
  const [examType, setExamType] = useState<ExamType | ''>('');
  const [difficulty, setDifficulty] = useState<Difficulty | ''>('');
  const [teacherRecommendedOnly, setTeacherRecommendedOnly] = useState(false);
  const [frequentlyAskedOnly, setFrequentlyAskedOnly] = useState(false);
  const [hasSolutionOnly, setHasSolutionOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [sort, setSort] = useState('createdAt,desc');
  const [page, setPage] = useState(0);
  const [showFilters, setShowFilters] = useState(true);

  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [courses, setCourses] = useState<CourseResponse[]>([]);
  const [subjects, setSubjects] = useState<SubjectResponse[]>([]);

  const [papersPage, setPapersPage] = useState<PageResponse<PaperResponse> | null>(null);
  const [loadingPapers, setLoadingPapers] = useState(true);
  const [papersError, setPapersError] = useState<string | null>(null);

  const [spotlightPapers, setSpotlightPapers] = useState<PaperResponse[]>([]);
  const [loadingSpotlight, setLoadingSpotlight] = useState(true);

  const [activePaper, setActivePaper] = useState<PaperResponse | null>(null);

  const effectiveUniversityId = useMemo(() => {
    if (allUniversities) {
      return selectedUniversityId ? Number(selectedUniversityId) : undefined;
    }
    return user?.universityId ?? undefined;
  }, [allUniversities, selectedUniversityId, user?.universityId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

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
    let active = true;
    courseApi
      .list({
        universityId: effectiveUniversityId,
        allUniversities: allUniversities && !selectedUniversityId,
      })
      .then((data) => {
        if (!active) return;
        setCourses(data);
        if (courseId && !data.some((c) => String(c.id) === courseId)) {
          setCourseId('');
        }
      })
      .catch(() => {
        if (active) setCourses([]);
      });
    return () => {
      active = false;
    };
  }, [effectiveUniversityId, allUniversities, selectedUniversityId, courseId]);

  useEffect(() => {
    let active = true;
    subjectApi
      .list({
        universityId: effectiveUniversityId,
        courseId: courseId ? Number(courseId) : undefined,
        semester: semester ? Number(semester) : undefined,
        allUniversities: allUniversities && !selectedUniversityId && !courseId,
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
  }, [effectiveUniversityId, allUniversities, selectedUniversityId, courseId, semester, subjectId]);

  useEffect(() => {
    let active = true;
    setLoadingSpotlight(true);

    const scopeParams = {
      universityId: effectiveUniversityId,
      allUniversities: allUniversities && !selectedUniversityId,
      size: 3,
      page: 0,
      sort: 'mustDoCount,desc',
    };

    paperApi
      .list({ ...scopeParams, teacherRecommended: true })
      .then(async (res) => {
        if (!active) return;
        if (res.content.length > 0) {
          setSpotlightPapers(res.content);
          return;
        }
        const fallback = await paperApi.list({ ...scopeParams, frequentlyAsked: true });
        if (active) {
          setSpotlightPapers(fallback.content);
        }
      })
      .catch(() => {
        if (active) setSpotlightPapers([]);
      })
      .finally(() => {
        if (active) setLoadingSpotlight(false);
      });

    return () => {
      active = false;
    };
  }, [effectiveUniversityId, allUniversities, selectedUniversityId]);

  const fetchPapers = useCallback(async () => {
    setLoadingPapers(true);
    setPapersError(null);

    const parsedYear = examYear.trim() ? Number(examYear.trim()) : undefined;
    const validYear =
      parsedYear && Number.isInteger(parsedYear) && parsedYear >= 1950 && parsedYear <= 2100
        ? parsedYear
        : undefined;

    try {
      const data = await paperApi.list({
        universityId: effectiveUniversityId,
        courseId: courseId ? Number(courseId) : undefined,
        semester: semester ? Number(semester) : undefined,
        subjectId: subjectId ? Number(subjectId) : undefined,
        examYear: validYear,
        examType: examType || undefined,
        difficulty: difficulty || undefined,
        frequentlyAsked: frequentlyAskedOnly ? true : undefined,
        teacherRecommended: teacherRecommendedOnly ? true : undefined,
        hasSolution: hasSolutionOnly ? true : undefined,
        q: debouncedQuery || undefined,
        allUniversities:
          allUniversities && !selectedUniversityId && !courseId && !subjectId,
        page,
        size: PAGE_SIZE,
        sort,
      });
      setPapersPage(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setPapersError(err.message);
      } else {
        setPapersError('Could not load question papers. Make sure the backend is running.');
      }
    } finally {
      setLoadingPapers(false);
    }
  }, [
    effectiveUniversityId,
    courseId,
    semester,
    subjectId,
    examYear,
    examType,
    difficulty,
    frequentlyAskedOnly,
    teacherRecommendedOnly,
    hasSolutionOnly,
    debouncedQuery,
    allUniversities,
    selectedUniversityId,
    page,
    sort,
  ]);

  useEffect(() => {
    void fetchPapers();
  }, [fetchPapers]);

  useEffect(() => {
    if (!deepLinkedPaperId) return;
    const numericId = Number(deepLinkedPaperId);
    if (!Number.isInteger(numericId) || numericId <= 0) return;

    let active = true;
    paperApi
      .getById(numericId)
      .then((paper) => {
        if (active) setActivePaper(paper);
      })
      .catch((err) => {
        if (active) {
          setPapersError(
            err instanceof ApiError ? err.message : 'Could not open linked paper.',
          );
        }
      });

    return () => {
      active = false;
    };
  }, [deepLinkedPaperId]);

  const handlePaperUpdated = useCallback((updated: PaperResponse) => {
    setActivePaper((curr) => (curr && curr.id === updated.id ? updated : curr));
    setPapersPage((curr) =>
      curr
        ? {
            ...curr,
            content: curr.content.map((item) => (item.id === updated.id ? updated : item)),
          }
        : curr,
    );
    setSpotlightPapers((curr) =>
      curr.map((item) => (item.id === updated.id ? updated : item)),
    );
  }, []);

  const handleQuickDownloaded = useCallback((paperId: number) => {
    void paperApi
      .getById(paperId)
      .then(handlePaperUpdated)
      .catch(() => {
        // ignore silent refresh failure
      });
  }, [handlePaperUpdated]);

  const resetFilters = () => {
    setSelectedUniversityId('');
    setCourseId('');
    setSemester('');
    setSubjectId('');
    setExamYear('');
    setExamType('');
    setDifficulty('');
    setTeacherRecommendedOnly(false);
    setFrequentlyAskedOnly(false);
    setHasSolutionOnly(false);
    setSearchInput('');
    setDebouncedQuery('');
    setSort('createdAt,desc');
    setPage(0);
  };

  const activeFilterCount =
    [
      selectedUniversityId,
      courseId,
      semester,
      subjectId,
      examYear.trim(),
      examType,
      difficulty,
      debouncedQuery,
    ].filter(Boolean).length +
    (teacherRecommendedOnly ? 1 : 0) +
    (frequentlyAskedOnly ? 1 : 0) +
    (hasSolutionOnly ? 1 : 0);

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <BookOpen className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Question Papers Library
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {allUniversities ? (
              <>Exploring papers across approved universities.</>
            ) : (
              <>
                Showing papers for{' '}
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                  {user?.universityName}
                </span>
                .
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.universityId ? (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setAllUniversities(false);
                  setSelectedUniversityId('');
                  setPage(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !allUniversities
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                My University
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllUniversities(true);
                  setPage(0);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  allUniversities
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                <Globe className="h-3.5 w-3.5" />
                All Universities
              </button>
            </div>
          ) : (
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300"
            >
              <Building2 className="h-3.5 w-3.5" />
              Set Home University in Profile
            </Link>
          )}

          <button
            type="button"
            onClick={() => setShowFilters((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {showFilters ? 'Hide Filters' : 'Show Filters'}
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </section>

      <ExamPrepSpotlight
        papers={spotlightPapers}
        loading={loadingSpotlight}
        onSelectPaper={setActivePaper}
      />

      {showFilters && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search paper title or subject..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3.5 pl-10 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {allUniversities && (
              <div className="md:col-span-3">
                <select
                  aria-label="Filter by university"
                  value={selectedUniversityId}
                  onChange={(e) => {
                    setSelectedUniversityId(e.target.value);
                    setCourseId('');
                    setSubjectId('');
                    setPage(0);
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">All Universities</option>
                  {universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={allUniversities ? 'md:col-span-2' : 'md:col-span-4'}>
              <select
                aria-label="Sort papers"
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(0);
                }}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={allUniversities ? 'md:col-span-2' : 'md:col-span-3'}>
              <button
                type="button"
                onClick={resetFilters}
                disabled={activeFilterCount === 0 && sort === 'createdAt,desc'}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <select
              aria-label="Filter by course"
              value={courseId}
              onChange={(e) => {
                setCourseId(e.target.value);
                setSubjectId('');
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by semester"
              value={semester}
              onChange={(e) => {
                setSemester(e.target.value);
                setSubjectId('');
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={sem}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Sem {s.semester})
                </option>
              ))}
            </select>

            <input
              type="number"
              min={1950}
              max={2100}
              placeholder="Exam Year (e.g. 2024)"
              value={examYear}
              onChange={(e) => {
                setExamYear(e.target.value);
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <select
              aria-label="Filter by exam type"
              value={examType}
              onChange={(e) => {
                setExamType(e.target.value as ExamType | '');
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Exam Types</option>
              {EXAM_TYPES.map((type) => (
                <option key={type} value={type}>
                  {formatExamType(type)}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by difficulty"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value as Difficulty | '');
                setPage(0);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Any Difficulty</option>
              {DIFFICULTIES.map((diff) => (
                <option key={diff} value={diff}>
                  {formatDifficultyLabel(diff)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setTeacherRecommendedOnly((prev) => !prev);
                setPage(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                teacherRecommendedOnly
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Teacher Recommended
            </button>

            <button
              type="button"
              onClick={() => {
                setFrequentlyAskedOnly((prev) => !prev);
                setPage(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                frequentlyAskedOnly
                  ? 'border-rose-400 bg-rose-100 text-rose-800 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Frequently Asked
            </button>

            <button
              type="button"
              onClick={() => {
                setHasSolutionOnly((prev) => !prev);
                setPage(0);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                hasSolutionOnly
                  ? 'border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Has Solution PDF
            </button>
          </div>
        </section>
      )}

      {papersError && <AlertBanner variant="error" message={papersError} />}

      {loadingPapers ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : papersPage && papersPage.content.length > 0 ? (
        <>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {papersPage.content.length}
              </strong>{' '}
              of{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {papersPage.totalElements}
              </strong>{' '}
              papers
            </span>
            <span>
              Page {papersPage.page + 1} of {Math.max(1, papersPage.totalPages)}
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {papersPage.content.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                onSelect={setActivePaper}
                onDownloaded={handleQuickDownloaded}
                onPaperUpdated={handlePaperUpdated}
              />
            ))}
          </div>

          {papersPage.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={papersPage.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {papersPage.page + 1} / {papersPage.totalPages}
              </span>

              <button
                type="button"
                disabled={papersPage.last}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <BookOpen className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No matching question papers found
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Try clearing some filters, switching to <strong>All Universities</strong>, or uploading
            papers once we build the Teacher Hub in FE-4.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                Clear All Filters
              </button>
            )}
            {!allUniversities && (
              <button
                type="button"
                onClick={() => {
                  setAllUniversities(true);
                  setPage(0);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Explore All Universities
              </button>
            )}
          </div>
        </div>
      )}

      {activePaper && (
        <PaperDetailModal
          paper={activePaper}
          onClose={() => {
            setActivePaper(null);
            if (deepLinkedPaperId) {
              const next = new URLSearchParams(searchParams);
              next.delete('paperId');
              setSearchParams(next, { replace: true });
            }
          }}
          onPaperUpdated={handlePaperUpdated}
        />
      )}
    </div>
  );
}
