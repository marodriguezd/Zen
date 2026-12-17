import type React from 'react';
import { Trophy, Clock, TrendingUp } from 'lucide-react';

export function formatTimeDigital(seconds: number): string {
  const safeSec = Number.isFinite(seconds) && seconds >= 0 ? Math.round(seconds) : 0;
  const m = Math.floor(safeSec / 60);
  const s = Math.floor(safeSec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export interface RoundRetentionBarChartProps {
  retentionTimes: number[];
  bestRetentionSec?: number;
  compact?: boolean;
  langDict?: Record<string, string>;
}

export const RoundRetentionBarChart: React.FC<RoundRetentionBarChartProps> = ({
  retentionTimes,
  bestRetentionSec = 0,
  compact = false,
  langDict = {},
}) => {
  const validTimes = Array.isArray(retentionTimes)
    ? retentionTimes.map((t) => (Number.isFinite(t) && t >= 0 ? Math.round(t) : 0))
    : [];

  if (validTimes.length === 0) {
    return null;
  }

  // Reduce, never Math.max(...array): the spread throws RangeError on an
  // unbounded retentionTimes array (audit M-01).
  const maxInSession = validTimes.reduce((m, t) => Math.max(m, t), 1);
  const totalRetention = validTimes.reduce((acc, t) => acc + t, 0);
  const avgRetention = Math.round(totalRetention / validTimes.length);
  const bestRoundIndex = validTimes.indexOf(validTimes.reduce((m, t) => Math.max(m, t), 0));

  return (
    <div
      className={
        compact
          ? 'my-[0.35rem] w-full py-[0.4rem]'
          : 'my-[0.85rem] w-full rounded-[14px] border border-foreground/10 bg-foreground/[0.03] px-4 py-[0.85rem]'
      }
    >
      {!compact && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-[0.2rem] border-b border-(--zen-divider) pb-[0.4rem]">
          {/* Title and average wrap onto two lines instead of colliding
              when a long localized label («Promedio de apnea») meets the
              narrow results card (device QA, 1.1.2 defect 9). */}
          <span className="flex items-center gap-[0.35rem] text-[0.88rem] font-bold whitespace-nowrap text-primary">
            <TrendingUp size={16} />
            {langDict.retentionGraphTitle || 'Retención por Ronda'}
          </span>
          <span className="text-[0.75rem] whitespace-nowrap text-muted-foreground">
            {langDict.avgRetentionLabel || 'Promedio'}: {formatTimeDigital(avgRetention)}
          </span>
        </div>
      )}

      <div className={`flex flex-col ${compact ? 'gap-[0.4rem]' : 'gap-[0.6rem]'}`}>
        {validTimes.map((sec, idx) => {
          const widthPct = Math.max(12, Math.round((sec / maxInSession) * 100));
          const isBestRound = idx === bestRoundIndex && validTimes.length > 1;
          const isAllTimeBest = bestRetentionSec > 0 && sec >= bestRetentionSec;

          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: la posición ES la identidad de la ronda (ronda 1, 2, 3…); la lista se renderiza entera y nunca se reordena ni se filtra
            <div key={idx} className="flex items-center gap-[0.6rem]">
              <div
                className={`${compact ? 'min-w-[26px] text-[0.74rem]' : 'min-w-9 text-[0.82rem]'} font-semibold ${
                  isBestRound ? 'text-(--zen-warm-amber)' : 'text-muted-foreground'
                }`}
              >
                R{idx + 1}
              </div>

              <div
                className={`relative flex flex-1 items-center overflow-hidden rounded-md bg-foreground/[0.06] ${
                  compact ? 'h-4' : 'h-[22px]'
                }`}
              >
                {/* Bars run on the Verdigrís tokens (visual close, pass 6):
                    container → primary, with the best round keeping its
                    warm-amber end as its distinction. */}
                <div
                  className="h-full w-full rounded-md transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                  style={{
                    transform: `scaleX(${Math.max(0.08, widthPct / 100)})`,
                    transformOrigin: 'left',
                    background: isBestRound
                      ? 'linear-gradient(90deg, var(--primary) 0%, var(--zen-warm-amber) 100%)'
                      : 'linear-gradient(90deg, var(--primary-container) 0%, var(--primary) 100%)',
                  }}
                />

                <span
                  className={`absolute right-2 flex items-center gap-1 font-bold tracking-[0.02em] text-foreground [text-shadow:0_1px_2px_rgba(0,0,0,0.25)] ${
                    compact ? 'text-[0.7rem]' : 'text-[0.78rem]'
                  }`}
                >
                  {/* Theme-token text: the value sits at the track's right
                      end, past short bars — fixed white vanished on the
                      light theme's pale track (device QA, 1.1.2 defect 8). */}
                  {isAllTimeBest && <Trophy size={11} color="#ffd700" />}
                  {formatTimeDigital(sec)}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {!compact && (
        <div className="mt-3 flex justify-between border-t border-(--zen-divider) pt-[0.45rem] text-[0.75rem] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock size={13} />
            {langDict.totalLabel || 'Total'}:{' '}
            <strong className="text-foreground">{formatTimeDigital(totalRetention)}</strong>
          </span>
          <span>
            {validTimes.length === 1 ? langDict.roundUnit || 'Ronda' : langDict.roundsUnit || 'Rondas'}:{' '}
            <strong className="text-foreground">{validTimes.length}</strong>
          </span>
          <span className="flex items-center gap-1">
            <Trophy size={13} color="var(--zen-warm-amber, #ff7a00)" />
            {langDict.maxLabel || 'Max'}:{' '}
            <strong className="text-(--zen-warm-amber)">{formatTimeDigital(maxInSession)}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
