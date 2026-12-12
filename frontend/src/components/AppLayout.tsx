import type { ReactNode } from 'react';
import { Navbar } from './Navbar';

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      <footer className="border-t border-slate-200/80 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        ScoreFull — University PYQ & Exam Prep Platform
      </footer>
    </div>
  );
}
