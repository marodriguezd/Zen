import { Clock, TrendingUp, Trophy } from 'lucide-react';
import type React from 'react';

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

  if (compact) {
    return (
      <div className="my-[0.35rem] w-full py-[0.4rem]">
        <div className="flex flex-col gap-[0.4rem]">
          {validTimes.map((sec, idx) => {
            const widthPct = Math.max(12, Math.round((sec / maxInSession) * 100));
            const isBestRound = idx === bestRoundIndex && validTimes.length > 1;
            const isAllTimeBest = bestRetentionSec > 0 && sec >= bestRetentionSec;

            return (
              // biome-ignore lint/suspicious/noArrayIndexKey: la posición ES la identidad de la ronda (ronda 1, 2, 3…); la lista se renderiza entera y nunca se reordena ni se filtra
              <div key={idx} className="flex items-center gap-[0.6rem]">
                <div
                  className={`min-w-[26px] text-[0.74rem] font-semibold ${
                    isBestRound ? 'text-(--zen-warm-amber)' : 'text-muted-foreground'
                  }`}
                >
                  R{idx + 1}
                </div>

                <div className="relative flex h-4 flex-1 items-center overflow-hidden rounded-md bg-foreground/[0.06]">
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

                  <span className="absolute right-2 flex items-center gap-1 text-[0.7rem] font-bold tracking-[0.02em] text-foreground [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]">
                    {/* Theme-token text: the value sits at the track's right
                        end, past short bars — fixed white vanished on the
                        light theme's pale track (device QA, 1.1.2 defect 8). */}
                    {isAllTimeBest && <Trophy size={11} color="#f4ba3b" />}
                    {formatTimeDigital(sec)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full rounded-[1.05rem] corner-squircle border border-foreground/10 bg-card px-3 py-3">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-[0.2rem]">
        {/* Title and average wrap onto two lines instead of colliding
            when a long localized label («Promedio de apnea») meets the
            narrow results card (device QA, 1.1.2 defect 9). */}
        <span className="flex items-center gap-[0.35rem] text-[0.88rem] font-bold whitespace-nowrap text-foreground">
          <TrendingUp size={16} className="text-(--zen-phase-apnea-line)" />
          {langDict.retentionGraphTitle || 'Retención por Ronda'}
        </span>
        <span className="text-[0.75rem] whitespace-nowrap text-muted-foreground">
          {langDict.avgRetentionLabel || 'Promedio'}: {formatTimeDigital(avgRetention)}
        </span>
      </div>

      {/* Vertical bars, as the approved preview draws this chart on the
          results screen (06) and in the expanded Progress history (14):
          the value on top, an apnea-gradient squircle column, the round
          label below; the session's best round turns Verdigrís and
          carries the trophy. The grow animation mutates only transform
          (scaleY from the baseline), per the house animation rule. */}
      <div className="flex gap-2 px-0.5">
        {validTimes.map((sec, idx) => {
          const heightPct = Math.max(12, Math.round((sec / maxInSession) * 100));
          const isBestRound = idx === bestRoundIndex && validTimes.length > 1;
          const isAllTimeBest = bestRetentionSec > 0 && sec >= bestRetentionSec;

          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: la posición ES la identidad de la ronda (ronda 1, 2, 3…); la lista se renderiza entera y nunca se reordena ni se filtra
            <div key={idx} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span
                className={`flex items-center gap-1 text-[0.68rem] font-bold tracking-[0.02em] tabular-nums ${
                  isBestRound ? 'text-primary' : 'text-foreground/75'
                }`}
              >
                {(isBestRound || isAllTimeBest) && <Trophy size={11} className="shrink-0 text-(--zen-warm-amber)" />}
                {formatTimeDigital(sec)}
              </span>

              <div className="flex h-[4.75rem] w-full items-end">
                <div
                  className="h-full w-full rounded-t-[0.5rem] rounded-b-[0.3rem] corner-squircle transition-transform duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                  style={{
                    transform: `scaleY(${heightPct / 100})`,
                    transformOrigin: 'bottom',
                    background: isBestRound
                      ? 'linear-gradient(180deg, var(--zen-phase-rec-1) 0%, var(--zen-phase-rec-2) 100%)'
                      : 'linear-gradient(180deg, var(--zen-phase-apnea-1) 0%, var(--zen-phase-apnea-2) 100%)',
                  }}
                />
              </div>

              <span className={`text-[0.62rem] ${isBestRound ? 'font-bold text-primary' : 'text-muted-foreground'}`}>
                R{idx + 1}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-between border-t border-foreground/10 pt-[0.45rem] text-[0.75rem] text-muted-foreground">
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
          <Trophy size={13} color="var(--zen-warm-amber, #f2a541)" />
          {langDict.maxLabel || 'Max'}:{' '}
          <strong className="text-(--zen-warm-amber)">{formatTimeDigital(maxInSession)}</strong>
        </span>
      </div>
    </div>
  );
};
