import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Building2, ExternalLink, Flag, KeyRound, Save, UserCircle2 } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { useAuth } from '../context/AuthContext';
import { ApiError, reportApi, universityApi, userApi } from '../lib/api';
import { formatReportReason, formatShortDate } from '../lib/format';
import type {
  Gender,
  PaperReportResponse,
  ReportStatus,
  UniversityResponse,
} from '../types/api';

const REPORT_STATUS_STYLES: Record<ReportStatus, string> = {
  OPEN: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  RESOLVED: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  DISMISSED: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const GENDER_OPTIONS: { value: Gender; label: string }[] = [
  { value: 'MALE', label: 'Male' },
  { value: 'FEMALE', label: 'Female' },
  { value: 'OTHER', label: 'Other' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export function ProfilePage() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [gender, setGender] = useState<Gender | ''>(user?.gender ?? '');
  const [universityId, setUniversityId] = useState<string>(
    user?.universityId ? String(user.universityId) : '',
  );
  const [universities, setUniversities] = useState<UniversityResponse[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    fieldErrors?: Record<string, string>;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
    fieldErrors?: Record<string, string>;
  } | null>(null);

  const [myReports, setMyReports] = useState<PaperReportResponse[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setGender(user.gender ?? '');
      setUniversityId(user.universityId ? String(user.universityId) : '');
    }
  }, [user]);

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
    reportApi
      .getMine(0, 10)
      .then((data) => {
        if (active) setMyReports(data.content);
      })
      .catch(() => {
        if (active) setMyReports([]);
      })
      .finally(() => {
        if (active) setLoadingReports(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  const isStudent = user.role === 'STUDENT';

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setSavingProfile(true);

    try {
      const updated = await userApi.updateProfile({
        fullName: fullName.trim(),
        gender: gender || null,
        universityId: isStudent && universityId ? Number(universityId) : user.universityId,
      });
      setUser(updated);
      setProfileFeedback({
        type: 'success',
        message: 'Profile updated successfully.',
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setProfileFeedback({
          type: 'error',
          message: err.message,
          fieldErrors: err.fieldErrors,
        });
      } else {
        setProfileFeedback({
          type: 'error',
          message: 'Failed to update profile.',
        });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        type: 'error',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    setSavingPassword(true);
    try {
      await userApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        type: 'success',
        message: 'Password changed successfully.',
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setPasswordFeedback({
          type: 'error',
          message: err.message,
          fieldErrors: err.fieldErrors,
        });
      } else {
        setPasswordFeedback({
          type: 'error',
          message: 'Failed to change password.',
        });
      }
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            <UserCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{user.fullName}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{user.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {user.role}
          </span>
          <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            {user.status}
          </span>
          {user.universityName && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <Building2 className="h-3.5 w-3.5" />
              {user.universityName}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">
            Profile & University
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Update your name, gender, or active university feed.
          </p>

          {profileFeedback && (
            <div className="mb-4">
              <AlertBanner
                variant={profileFeedback.type}
                message={profileFeedback.message}
                fieldErrors={profileFeedback.fieldErrors}
              />
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-gender"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Gender
              </label>
              <select
                id="profile-gender"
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

            <div>
              <label
                htmlFor="profile-university"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                University
              </label>
              {isStudent ? (
                <select
                  id="profile-university"
                  value={universityId}
                  onChange={(e) => setUniversityId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Select your university</option>
                  {universities.map((uni) => (
                    <option key={uni.id} value={uni.id}>
                      {uni.name} ({uni.city})
                    </option>
                  ))}
                </select>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  {user.universityName ?? 'Platform-wide account'}
                  <p className="mt-1 text-xs text-slate-400">
                    Only students can switch universities from their profile.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">
            Change Password
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Use a strong password of at least 8 characters.
          </p>

          {passwordFeedback && (
            <div className="mb-4">
              <AlertBanner
                variant={passwordFeedback.type}
                message={passwordFeedback.message}
                fieldErrors={passwordFeedback.fieldErrors}
              />
            </div>
          )}

          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div>
              <label
                htmlFor="current-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="new-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                New password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-password"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              <KeyRound className="h-4 w-4" />
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      <section
        id="my-reports"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-4 flex items-center gap-2">
          <Flag className="h-4 w-4 text-rose-500" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            My Submitted Reports
          </h2>
        </div>

        {loadingReports ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading your reports...</p>
        ) : myReports.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            You haven’t reported any paper issues. If you spot a blurry scan or wrong subject, use
            the <strong>Report</strong> button inside any paper preview.
          </p>
        ) : (
          <div className="space-y-3">
            {myReports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/papers?paperId=${rep.paperId}`}
                      className="inline-flex items-center gap-1 font-semibold text-slate-900 transition hover:text-indigo-600 hover:underline dark:text-white dark:hover:text-indigo-400"
                    >
                      {rep.paperTitle}
                      <ExternalLink className="h-3.5 w-3.5 opacity-60" />
                    </Link>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${REPORT_STATUS_STYLES[rep.status]}`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {formatReportReason(rep.reason)}
                    {rep.description ? ` — ${rep.description}` : ''}
                  </p>
                  {rep.resolutionNote && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-300">
                      Moderator note: {rep.resolutionNote}
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {formatShortDate(rep.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
