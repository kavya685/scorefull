import { Gauge, Users } from 'lucide-react';
import { formatDifficultyLabel } from '../lib/format';
import type { Difficulty } from '../types/api';

interface DifficultyMeterProps {
  difficulty: Difficulty | null;
  averageDifficulty: number | null;
  ratingCount: number;
  compact?: boolean;
}

const LEVEL_MAP: Record<Difficulty, { segments: number; barColor: string; badge: string }> = {
  EASY: {
    segments: 1,
    barColor: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  MEDIUM: {
    segments: 2,
    barColor: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  HARD: {
    segments: 3,
    barColor: 'bg-rose-500',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
};

function getPeerBarColor(avg: number): string {
  if (avg < 2.4) return 'bg-emerald-500';
  if (avg < 3.7) return 'bg-amber-500';
  return 'bg-rose-500';
}

export function DifficultyMeter({
  difficulty,
  averageDifficulty,
  ratingCount,
  compact = false,
}: DifficultyMeterProps) {
  const tagStyle = difficulty ? LEVEL_MAP[difficulty] : null;
  const peerPercent =
    averageDifficulty != null ? Math.min(100, Math.max(0, (averageDifficulty / 5) * 100)) : 0;

  return (
    <div className={`space-y-2 ${compact ? 'text-xs' : 'text-sm'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
          <Gauge className="h-3.5 w-3.5 text-slate-400" />
          Difficulty
        </span>

        {tagStyle && difficulty ? (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={`h-2 w-4 rounded-full transition-colors ${
                    step <= tagStyle.segments
                      ? tagStyle.barColor
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>
            <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${tagStyle.badge}`}>
              {formatDifficultyLabel(difficulty)}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">Not tagged</span>
        )}
      </div>

      {averageDifficulty != null && ratingCount > 0 && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" />
              Peer feel ({ratingCount} {ratingCount === 1 ? 'vote' : 'votes'})
            </span>
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {averageDifficulty.toFixed(1)} / 5
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all ${getPeerBarColor(averageDifficulty)}`}
              style={{ width: `${peerPercent}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
