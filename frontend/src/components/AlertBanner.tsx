import { AlertCircle, CheckCircle2 } from 'lucide-react';

interface AlertBannerProps {
  variant: 'error' | 'success' | 'info';
  title?: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

const STYLES = {
  error:
    'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200',
  success:
    'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200',
};

export function AlertBanner({ variant, title, message, fieldErrors }: AlertBannerProps) {
  const Icon = variant === 'success' ? CheckCircle2 : AlertCircle;
  const entries = fieldErrors ? Object.entries(fieldErrors) : [];

  return (
    <div className={`rounded-xl border px-4 py-3 text-sm ${STYLES[variant]}`} role="alert">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
        <div className="space-y-1">
          {title && <p className="font-semibold">{title}</p>}
          <p>{message}</p>
          {entries.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs opacity-90">
              {entries.map(([field, err]) => (
                <li key={field}>
                  <span className="font-medium">{field}:</span> {err}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
