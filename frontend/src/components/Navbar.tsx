import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bookmark,
  BarChart3,
  GraduationCap,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UploadCloud,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { Role } from '../types/api';

const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Student',
  TEACHER: 'Teacher',
  UNIVERSITY_ADMIN: 'Uni Admin',
  ADMIN: 'Platform Admin',
};

const ROLE_BADGE_CLASSES: Record<Role, string> = {
  STUDENT: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  TEACHER: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  UNIVERSITY_ADMIN: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  ADMIN: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};

export function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
    }`;

  const canManageCatalog =
    user?.role === 'TEACHER' || user?.role === 'UNIVERSITY_ADMIN' || user?.role === 'ADMIN';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/30">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-lg text-slate-900 dark:text-white">
              Score<span className="text-indigo-600 dark:text-indigo-400">Full</span>
            </span>
          </Link>

          {user && (
            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/papers" className={navLinkClass}>
                <BookOpen className="h-4 w-4" />
                Papers
              </NavLink>
              <NavLink to="/bookmarks" className={navLinkClass}>
                <Bookmark className="h-4 w-4" />
                Bookmarks
              </NavLink>
              <NavLink to="/polls" className={navLinkClass}>
                <BarChart3 className="h-4 w-4" />
                Polls
              </NavLink>
              {canManageCatalog && (
                <NavLink to="/teacher" className={navLinkClass}>
                  <UploadCloud className="h-4 w-4" />
                  Teacher Hub
                </NavLink>
              )}
              {(user.role === 'UNIVERSITY_ADMIN' || user.role === 'ADMIN') && (
                <NavLink
                  to={user.role === 'ADMIN' ? '/admin' : '/university-admin'}
                  className={navLinkClass}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/profile"
                className="hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-sm transition hover:border-indigo-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-indigo-700 sm:flex"
              >
                <User className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span className="max-w-32 truncate font-medium text-slate-800 dark:text-slate-100">
                  {user.fullName}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${ROLE_BADGE_CLASSES[user.role]}`}
                >
                  {ROLE_LABELS[user.role]}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 sm:flex"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden dark:border-slate-700 dark:text-slate-200"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-900">
          {user ? (
            <div className="space-y-1">
              <NavLink to="/papers" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <BookOpen className="h-4 w-4" />
                Papers
              </NavLink>
              <NavLink to="/bookmarks" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <Bookmark className="h-4 w-4" />
                Bookmarks
              </NavLink>
              <NavLink to="/polls" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <BarChart3 className="h-4 w-4" />
                Polls
              </NavLink>
              {canManageCatalog && (
                <NavLink to="/teacher" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                  <UploadCloud className="h-4 w-4" />
                  Teacher Hub
                </NavLink>
              )}
              {(user.role === 'UNIVERSITY_ADMIN' || user.role === 'ADMIN') && (
                <NavLink
                  to={user.role === 'ADMIN' ? '/admin' : '/university-admin'}
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </NavLink>
              )}
              <NavLink to="/profile" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                <User className="h-4 w-4" />
                Profile ({user.fullName})
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              <NavLink to="/login" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Sign in
              </NavLink>
              <NavLink to="/signup" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Create account
              </NavLink>
              <NavLink
                to="/register-university"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                Register university
              </NavLink>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
