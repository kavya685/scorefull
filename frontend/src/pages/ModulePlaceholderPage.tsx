import { Link } from 'react-router-dom';
import { Hammer } from 'lucide-react';

interface ModulePlaceholderPageProps {
  moduleCode: string;
  title: string;
  description: string;
}

export function ModulePlaceholderPage({
  moduleCode,
  title,
  description,
}: ModulePlaceholderPageProps) {
  return (
    <div className="mx-auto max-w-xl py-12">
      <div className="space-y-4 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
          <Hammer className="h-6 w-6" />
        </div>
        <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          Scheduled for {moduleCode}
        </span>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600"
        >
          Back to Study Hub
        </Link>
      </div>
    </div>
  );
}
