import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { CreatePollModal } from '../components/CreatePollModal';
import { PollCard } from '../components/PollCard';
import { useAuth } from '../context/AuthContext';
import { ApiError, pollApi, subjectApi, universityApi } from '../lib/api';
import type {
  PageResponse,
  PollResponse,
  SubjectResponse,
  UniversityResponse,
} from '../types/api';

const PAGE_SIZE = 10;

export function PollsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const paperIdParam = searchParams.get('paperId');
  const paperTitleParam = searchParams.get('paperTitle');
  const activePaperId = paperIdParam ? Number(paperIdParam) : undefined;

  const [allUniversities, setAllUniversities] = useState<boolean>(
    () => !user?.universityId,
  );
  const [selectedUniversityId, setSelectedUniversityId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [page, setPage] = useState(0);

  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [subjects, setSubjects] = useState<SubjectResponse[]>([]);
  const [pollsPage, setPollsPage] = useState<PageResponse<PollResponse> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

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
    subjectApi
      .list({
        universityId: effectiveUniversityId,
        allUniversities: allUniversities && !selectedUniversityId,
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
  }, [effectiveUniversityId, allUniversities, selectedUniversityId, subjectId]);

  const loadPolls = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await pollApi.list({
        universityId: effectiveUniversityId,
        subjectId: subjectId ? Number(subjectId) : undefined,
        paperId: activePaperId,
        openOnly: openOnly ? true : undefined,
        q: debouncedQuery || undefined,
        allUniversities:
          allUniversities && !selectedUniversityId && !subjectId && !activePaperId,
        page,
        size: PAGE_SIZE,
        sort: 'createdAt,desc',
      });
      setPollsPage(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load polls.');
    } finally {
      setLoading(false);
    }
  }, [
    effectiveUniversityId,
    subjectId,
    activePaperId,
    openOnly,
    debouncedQuery,
    allUniversities,
    selectedUniversityId,
    page,
  ]);

  useEffect(() => {
    void loadPolls();
  }, [loadPolls]);

  const handleUpdated = useCallback((updated: PollResponse) => {
    setPollsPage((curr) =>
      curr
        ? {
            ...curr,
            content: curr.content.map((item) => (item.id === updated.id ? updated : item)),
          }
        : curr,
    );
  }, []);

  const handleDeleted = useCallback((pollId: number) => {
    setPollsPage((curr) =>
      curr
        ? {
            ...curr,
            content: curr.content.filter((item) => item.id !== pollId),
            totalElements: Math.max(0, curr.totalElements - 1),
          }
        : curr,
    );
  }, []);

  const clearPaperFilter = () => {
    searchParams.delete('paperId');
    searchParams.delete('paperTitle');
    setSearchParams(searchParams);
    setPage(0);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-white">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Campus & Subject Polls
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Ask peers what to prioritize, vote on tough papers, and check teacher polls.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user?.universityId && (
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
          )}

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create Poll
          </button>
        </div>
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search poll questions..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pr-3.5 pl-10 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        {allUniversities && (
          <select
            aria-label="Filter polls by university"
            value={selectedUniversityId}
            onChange={(e) => {
              setSelectedUniversityId(e.target.value);
              setSubjectId('');
              setPage(0);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="">All Universities</option>
            {universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Filter polls by subject"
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

        <button
          type="button"
          onClick={() => {
            setOpenOnly((prev) => !prev);
            setPage(0);
          }}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            openOnly
              ? 'border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
              : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Open Polls Only
        </button>

        {activePaperId && (
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            Paper: {paperTitleParam || `#${activePaperId}`}
            <button
              type="button"
              onClick={clearPaperFilter}
              aria-label="Clear paper filter"
              className="rounded-full p-0.5 hover:bg-indigo-200/60 dark:hover:bg-indigo-900"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
      </section>

      {error && <AlertBanner variant="error" message={error} />}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : pollsPage && pollsPage.content.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {pollsPage.content.map((poll) => (
              <PollCard
                key={poll.id}
                poll={poll}
                onUpdated={handleUpdated}
                onDeleted={handleDeleted}
              />
            ))}
          </div>

          {pollsPage.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={pollsPage.first}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                {pollsPage.page + 1} / {pollsPage.totalPages}
              </span>
              <button
                type="button"
                disabled={pollsPage.last}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <BarChart3 className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No polls found</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Start a quick poll to ask classmates which papers or units are highest yield.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" />
            Create First Poll
          </button>
        </div>
      )}

      {showCreateModal && (
        <CreatePollModal
          initialPaperId={activePaperId ?? null}
          initialPaperTitle={paperTitleParam}
          onClose={() => setShowCreateModal(false)}
          onCreated={() => {
            setShowCreateModal(false);
            setPage(0);
            void loadPolls();
          }}
        />
      )}
    </div>
  );
}
