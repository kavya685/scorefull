import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpenCheck, Eye, EyeOff, GraduationCap, UserPlus } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ApiError, authApi, universityApi } from '../lib/api';
import type { Gender, UniversityResponse } from '../types/api';

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export function SignupPage() {
  const navigate = useNavigate();

  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [gender, setGender] = useState<Gender | ''>('');
  const [universityId, setUniversityId] = useState<string>('');

  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [loadingUnis, setLoadingUnis] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | undefined>(undefined);
  const [teacherPendingName, setTeacherPendingName] = useState<string | null>(null);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors(undefined);

    if (role === 'TEACHER' && !universityId) {
      setError('Please select your approved university to register as a teacher.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await authApi.signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
        universityId: universityId ? Number(universityId) : null,
        gender: gender || null,
      });

      if (created.role === 'TEACHER') {
        setTeacherPendingName(created.universityName || 'your university');
      } else {
        navigate('/login', {
          state: {
            signupMessage: 'Student account created! You can now sign in with your email and password.',
          },
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setError('Unable to connect to the server. Make sure the backend is running.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (teacherPendingName) {
    return (
      <div className="mx-auto max-w-md py-6">
        <div className="space-y-4 rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-sm dark:border-emerald-900/60 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <BookOpenCheck className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Teacher registration submitted!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your account is currently <span className="font-semibold">PENDING</span> verification by
            the university admin for <span className="font-semibold">{teacherPendingName}</span>.
            Once approved, you can sign in and start uploading papers.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg py-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
            <UserPlus className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Create your ScoreFull account
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Join as a student for instant access, or register as a verified teacher.
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setRole('STUDENT')}
            className={`rounded-2xl border p-3.5 text-left transition ${
              role === 'STUDENT'
                ? 'border-indigo-500 bg-indigo-50/80 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/60'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Student
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Instant access to browse, rate, and bookmark PYQs.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setRole('TEACHER')}
            className={`rounded-2xl border p-3.5 text-left transition ${
              role === 'TEACHER'
                ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/60'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
              <BookOpenCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Teacher
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Requires approval by your university admin.
            </p>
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
              htmlFor="signup-name"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@university.edu"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="signup-password"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Password <span className="text-xs font-normal text-slate-400">(min 8 characters)</span>
            </label>
            <div className="relative">
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-university"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                University {role === 'TEACHER' ? '(required)' : '(optional)'}
              </label>
              <select
                id="signup-university"
                required={role === 'TEACHER'}
                disabled={loadingUnis}
                value={universityId}
                onChange={(e) => setUniversityId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">
                  {loadingUnis
                    ? 'Loading universities...'
                    : role === 'TEACHER'
                      ? 'Select university'
                      : 'Choose later in profile'}
                </option>
                {universities.map((uni) => (
                  <option key={uni.id} value={uni.id}>
                    {uni.name} ({uni.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="signup-gender"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Gender <span className="text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <select
                id="signup-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender | '')}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Not specified</option>
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating account...' : `Sign Up as ${role === 'TEACHER' ? 'Teacher' : 'Student'}`}
          </button>
        </form>

        <p className="mt-6 border-t border-slate-200 pt-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
