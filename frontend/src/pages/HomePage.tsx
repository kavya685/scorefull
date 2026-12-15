import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Bookmark,
  Building2,
  CheckCircle2,
  FileSearch,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { universityApi } from '../lib/api';
import type { UniversityResponse } from '../types/api';

export function HomePage() {
  const { user } = useAuth();
  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [loadingUnis, setLoadingUnis] = useState(true);

  useEffect(() => {
    let active = true;
    universityApi
      .getApproved()
      .then((data) => {
        if (active) setUniversities(data);
      })
      .catch(() => {
        if (active) setUniversities([]);
      })
      .finally(() => {
        if (active) setLoadingUnis(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (user) {
    return (
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl border border-indigo-200/70 bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-8 text-white shadow-lg dark:border-indigo-900/60">
          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide uppercase backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Study Hub
              </span>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Welcome back, {user.fullName}
              </h1>
              <p className="max-w-xl text-sm text-indigo-100 sm:text-base">
                {user.universityName ? (
                  <>
                    Studying under <span className="font-semibold text-white">{user.universityName}</span>.
                    Your courses, papers, and polls stay tailored to your campus.
                  </>
                ) : (
                  <>
                    No university selected yet. Pick your university in your profile to unlock a
                    personalized PYQ feed.
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/papers"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <BookOpen className="h-4 w-4" />
                Browse Papers
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Manage Profile
              </Link>
            </div>
          </div>
        </section>

        {user.role === 'STUDENT' && !user.universityId && (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center dark:border-amber-900/60 dark:bg-amber-950/40">
            <div className="space-y-1">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                Choose your university to personalize your feed
              </p>
              <p className="text-sm text-amber-800/90 dark:text-amber-300/90">
                Setting your university automatically filters courses, subjects, and past papers for
                your syllabus.
              </p>
            </div>
            <Link
              to="/profile"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-500"
            >
              Pick University
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/papers"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <FileSearch className="h-5 w-5" />
            </div>
            <h2 className="font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
              Question Papers & Solutions
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Filter by course, semester, exam type, difficulty, and teacher spotlights with inline
              PDF preview.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
              Open Papers Library <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/bookmarks"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Bookmark className="h-5 w-5" />
            </div>
            <h2 className="font-semibold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
              Saved Revision Bookmarks
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Keep high-yield and must-do papers one click away during exam week.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              View Saved Bookmarks <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/polls"
            className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700"
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h2 className="font-semibold text-slate-900 group-hover:text-amber-600 dark:text-white dark:group-hover:text-amber-400">
              Campus Study Polls
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Vote on tough exam topics, paper difficulty, and teacher revision polls.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-amber-600 dark:text-amber-400">
              Open Campus Polls <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        </section>

        {(user.role === 'TEACHER' ||
          user.role === 'UNIVERSITY_ADMIN' ||
          user.role === 'ADMIN') && (
          <section className="grid gap-5 sm:grid-cols-2">
            <Link
              to="/teacher"
              className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
            >
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <UploadCloud className="h-5 w-5" />
              </div>
              <h2 className="font-semibold text-slate-900 group-hover:text-emerald-600 dark:text-white dark:group-hover:text-emerald-400">
                Teacher Catalog & Upload Hub
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                Create courses and subjects, upload question paper & solution PDFs, and spotlight
                important papers.
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Open Teacher Hub <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            {(user.role === 'UNIVERSITY_ADMIN' || user.role === 'ADMIN') && (
              <Link
                to={user.role === 'ADMIN' ? '/admin' : '/university-admin'}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-rose-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-700"
              >
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-slate-900 group-hover:text-rose-600 dark:text-white dark:group-hover:text-rose-400">
                  {user.role === 'ADMIN' ? 'Platform Admin Console' : 'University Admin Console'}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {user.role === 'ADMIN'
                    ? 'Approve universities, verify teachers, and resolve reported issues.'
                    : 'Verify or revoke teachers and resolve reported paper issues for your campus.'}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  Open Admin Console <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            )}
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            University PYQ & Exam Prep Hub
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            Prepare smarter with{' '}
            <span className="text-indigo-600 dark:text-indigo-400">verified past papers</span>
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-600 sm:text-lg dark:text-slate-300">
            Discover previous year question papers organized by University, Course, Semester, and
            Subject—complete with difficulty meters, teacher exam tips, and solution PDFs.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-500"
            >
              Create Student / Teacher Account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Sign In
            </Link>
            <Link
              to="/register-university"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/60"
            >
              <Building2 className="h-4 w-4" />
              Register University
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
            <BookOpen className="h-5 w-5" />
          </div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Structured by Syllabus</h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Browse cleanly from University → Course → Semester (1–8) → Subject without hunting
            through messy folders.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <UserCheck className="h-5 w-5" />
          </div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Teacher Spotlights</h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Verified faculty highlight high-yield papers with exam-prep notes and upload answer
            keys.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
            <UploadCloud className="h-5 w-5" />
          </div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Crowd-Rated Difficulty</h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            See peer difficulty ratings, Must-Do votes, and short revision tips before you solve a
            paper.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Approved Universities on ScoreFull
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Students can join any approved campus or explore across universities.
            </p>
          </div>
          <Link
            to="/register-university"
            className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Add yours →
          </Link>
        </div>

        {loadingUnis ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading universities...</p>
        ) : universities.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
            No approved universities loaded yet. Start the backend server or register a university
            to see campuses appear here.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {universities.map((uni) => (
              <div
                key={uni.id}
                className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{uni.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{uni.city}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
