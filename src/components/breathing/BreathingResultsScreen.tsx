import { Flame } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateBreathingSession as updateStoreSession } from '../../services/zenStore';
import { HexagonEmblem } from '../HexagonEmblem';
import { RoundRetentionBarChart } from '../RoundRetentionBarChart';
import { Button } from '../ui/button';
import { breathingStreaks, loadBreathingHistory, updateBreathingSession } from './history';
import { formatTimeDigital, tr } from './text';
import type { BreathingSession } from './useBreathingSession';

const SENSATION_OPTIONS = [
  { id: 'tingling', icon: '✨' },
  { id: 'lightheaded', icon: '☁️' },
  { id: 'calm', icon: '🧘' },
  { id: 'heat', icon: '🔥' },
  { id: 'euphoria', icon: '⚡' },
] as const;

export function BreathingResultsScreen({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { roundResults, sessionDuration, savedSessionId } = session;
  const [selectedSensations, setSelectedSensations] = useState<string[]>([]);
  const [streaks, setStreaks] = useState(() => breathingStreaks(loadBreathingHistory()));

  const totalRetentionTime = roundResults.reduce((acc, r) => acc + r.retentionTime, 0);
  const averageRetentionTime = roundResults.length > 0 ? Math.round(totalRetentionTime / roundResults.length) : 0;
  const totalSessionTime = sessionDuration ?? 0;

  useEffect(() => {
    if (savedSessionId) {
      setStreaks(breathingStreaks(loadBreathingHistory()));
    }
  }, [savedSessionId]);

  const toggleSensation = (id: string) => {
    const next = selectedSensations.includes(id)
      ? selectedSensations.filter((s) => s !== id)
      : [...selectedSensations, id];
    setSelectedSensations(next);
    if (savedSessionId) {
      updateBreathingSession(savedSessionId, { sensations: next });
      updateStoreSession(savedSessionId, { sensations: next });
    }
  };

  const dayWord = (count: number) => (count === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días');

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-3 px-2.5 py-6">
        {/* Header and cards follow the approved preview (screen 06):
            primary kicker over the left-aligned Syne title with the
            recovery hexagon, KPI clocks in Syne on monolith squircle
            cards — the apnea card on its phase container — and the
            deep-pair CTA full width. */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[0.65rem] font-bold tracking-[0.11em] text-primary uppercase">
              {tr(langDict, 'sessionCompletedKicker')}
            </div>
            <h2 className="mt-0.5 font-heading text-[1.35rem] leading-tight font-bold text-foreground">
              {tr(langDict, 'resultsTitle')}
            </h2>
          </div>
          <HexagonEmblem size={40} phase="recovery" progress={100} value="✓" className="shrink-0" />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[0.95rem] corner-squircle border border-foreground/10 bg-card px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-foreground">
              {formatTimeDigital(totalSessionTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-muted-foreground">
              {tr(langDict, 'totalSessionLabel')}
            </div>
          </div>
          <div className="rounded-[0.95rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-phase-apnea-line)_30%,transparent)] bg-(--zen-phase-apnea-bg) px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-(--zen-phase-apnea-line)">
              {formatTimeDigital(totalRetentionTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-(--zen-phase-apnea-fg)">
              {tr(langDict, 'totalRetentionLabel')}
            </div>
          </div>
          <div className="rounded-[0.95rem] corner-squircle border border-foreground/10 bg-card px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-primary">
              {formatTimeDigital(averageRetentionTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-muted-foreground">
              {tr(langDict, 'averageRetentionLabel')}
            </div>
          </div>
        </div>

        {roundResults.length > 0 && (
          <RoundRetentionBarChart
            retentionTimes={roundResults.map((r) => r.retentionTime)}
            compact={false}
            langDict={{
              retentionGraphTitle: tr(langDict, 'retentionGraphTitle'),
              avgRetentionLabel: tr(langDict, 'averageRetentionLabel'),
              roundUnit: tr(langDict, 'roundSingular'),
              roundsUnit: tr(langDict, 'roundsPlural'),
            }}
          />
        )}

        <div className="w-full rounded-[1.05rem] corner-squircle border border-foreground/10 bg-card p-3">
          <div className="mb-2 text-[0.88rem] font-bold text-foreground">{tr(langDict, 'sensationTitle')}</div>
          <div className="flex flex-wrap gap-1.5">
            {SENSATION_OPTIONS.map((opt) => {
              const active = selectedSensations.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleSensation(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-[0.6rem] corner-squircle border px-2.5 py-1.5 text-xs transition-all active:scale-95 ${
                    active
                      ? 'border-transparent bg-[var(--zen-verdigris-deep)] font-bold text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]'
                      : 'border-foreground/15 bg-foreground/5 font-medium text-foreground hover:bg-foreground/10'
                  }`}
                >
                  {active && <span aria-hidden="true">✓</span>}
                  <span>{opt.icon}</span>
                  <span>{tr(langDict, `sensation_${opt.id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center justify-between gap-2 rounded-[0.9rem] corner-squircle border border-foreground/10 bg-card px-3 py-2.5">
            <span className="text-[0.7rem] text-muted-foreground">{tr(langDict, 'currentStreak')}</span>
            <span className="flex items-center gap-1 font-heading text-[0.95rem] font-bold whitespace-nowrap text-(--zen-amber)">
              <Flame size={14} />
              {streaks.currentStreak} {dayWord(streaks.currentStreak)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-[0.9rem] corner-squircle border border-foreground/10 bg-card px-3 py-2.5">
            <span className="text-[0.7rem] text-muted-foreground">{tr(langDict, 'bestStreak')}</span>
            <span className="font-heading text-[0.95rem] font-bold whitespace-nowrap text-primary">
              {streaks.longestStreak} {dayWord(streaks.longestStreak)}
            </span>
          </div>
        </div>

        <Button
          type="button"
          size="lg-pill-bold"
          className="mt-auto w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
          onClick={session.resetSession}
        >
          {tr(langDict, 'newSessionBtn')}
        </Button>
      </div>
    </div>
  );
}
