import { Flame, Snowflake, Thermometer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateColdSession } from '../../services/zenStore';
import { Button } from '../ui/button';
import { hydroStreaks, loadHydroHistory, updateHydroSession } from './history';
import { formatTimeDigital, tr } from './text';
import type { HydroSession } from './useHydroSession';

const SENSATION_OPTIONS = [
  { id: 'no_shivering', labelKey: 'sensation_no_shivering', icon: '🛡️' },
  { id: 'core_control', labelKey: 'sensation_core_control', icon: '🔥' },
  { id: 'energized', labelKey: 'sensation_energized', icon: '⚡' },
  { id: 'quiet_mind', labelKey: 'sensation_quiet_mind', icon: '🧠' },
] as const;

export function HydroResultsScreen({ session, langDict }: { session: HydroSession; langDict: Record<string, string> }) {
  const { config, roundResults, savedSessionId } = session;
  const [tempValue, setTempValue] = useState<number | null>(null);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [selectedSensations, setSelectedSensations] = useState<string[]>([]);
  const [streaks, setStreaks] = useState(() => hydroStreaks(loadHydroHistory()));

  const totalTime = roundResults.reduce((acc, r) => acc + r.hotDuration + r.coldDuration, 0);
  const totalColdTime = roundResults.reduce((acc, r) => acc + r.coldDuration, 0);
  const averageColdTime = roundResults.length > 0 ? Math.round(totalColdTime / roundResults.length) : 0;

  useEffect(() => {
    if (savedSessionId) {
      setStreaks(hydroStreaks(loadHydroHistory()));
    }
  }, [savedSessionId]);

  const applyTempUpdate = (waterTemp: number | undefined, unit: 'C' | 'F') => {
    if (savedSessionId) {
      updateHydroSession(savedSessionId, { waterTemp, tempUnit: unit });
      updateColdSession(savedSessionId, { waterTemp, tempUnit: unit });
    }
  };

  const handleIncreaseTemp = () => {
    const next = tempValue === null ? (tempUnit === 'C' ? 12 : 54) : tempValue + 1;
    setTempValue(next);
    applyTempUpdate(next, tempUnit);
  };

  const handleDecreaseTemp = () => {
    const next = tempValue === null ? (tempUnit === 'C' ? 12 : 54) : Math.max(0, tempValue - 1);
    setTempValue(next);
    applyTempUpdate(next, tempUnit);
  };

  const handleToggleUnit = () => {
    const nextUnit = tempUnit === 'C' ? 'F' : 'C';
    let nextVal = tempValue;
    if (tempValue !== null) {
      nextVal = nextUnit === 'F' ? Math.round(tempValue * 1.8 + 32) : Math.round((tempValue - 32) / 1.8);
      setTempValue(nextVal);
    }
    setTempUnit(nextUnit);
    applyTempUpdate(nextVal ?? undefined, nextUnit);
  };

  const handleClearTemp = () => {
    setTempValue(null);
    applyTempUpdate(undefined, tempUnit);
  };

  const toggleSensation = (id: string) => {
    const next = selectedSensations.includes(id)
      ? selectedSensations.filter((s) => s !== id)
      : [...selectedSensations, id];
    setSelectedSensations(next);
    if (savedSessionId) {
      updateHydroSession(savedSessionId, { sensations: next });
      updateColdSession(savedSessionId, { sensations: next });
    }
  };

  const dayWord = (count: number) => (count === 1 ? langDict.dayUnit || 'día' : langDict.daysUnit || 'días');

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-3 px-2.5 py-6">
        {/* Header and cards follow the approved preview (screen 10):
            cold-line kicker over the left-aligned Syne title with the
            cold squircle tile, KPI clocks in Syne — the cold card on
            the glacier container, never mint — round rows as wells
            with the thermal pair under their breakdown title, and the
            deep-pair CTA full width. */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[0.65rem] font-bold tracking-[0.11em] text-(--zen-phase-cold-line) uppercase">
              {tr(langDict, 'hydroExposureCompletedKicker')}
            </div>
            <h2 className="mt-0.5 font-heading text-[1.35rem] leading-tight font-bold text-foreground">
              {tr(langDict, 'hydroResultsTitle')}
            </h2>
          </div>
          <div className="flex size-[2.4rem] shrink-0 items-center justify-center rounded-[0.8rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-phase-cold-1)_38%,transparent)] bg-(--zen-phase-cold-bg)">
            <Snowflake size={18} className="text-(--zen-phase-cold-line)" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-[0.95rem] corner-squircle border border-foreground/10 bg-card px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-foreground">
              {formatTimeDigital(totalTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-muted-foreground">
              {tr(langDict, 'hydroTotalTimeLabel')}
            </div>
          </div>
          <div className="rounded-[0.95rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-phase-cold-line)_30%,transparent)] bg-(--zen-phase-cold-bg) px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-(--zen-phase-cold-line)">
              {formatTimeDigital(totalColdTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-(--zen-phase-cold-fg)">
              {tr(langDict, 'hydroTotalColdTimeLabel')}
            </div>
          </div>
          <div className="rounded-[0.95rem] corner-squircle border border-foreground/10 bg-card px-2 py-2.5 text-center">
            <div className="font-heading text-[1.05rem] font-bold tabular-nums text-primary">
              {formatTimeDigital(averageColdTime)}
            </div>
            <div className="mt-0.5 text-[0.6rem] leading-tight text-muted-foreground">
              {tr(langDict, 'hydroAverageLabel')}
            </div>
          </div>
        </div>

        {roundResults.length > 0 && (
          <div className="w-full rounded-[1.05rem] corner-squircle border border-foreground/10 bg-card p-3">
            <div className="mb-2 text-[0.88rem] font-bold text-foreground">
              {tr(langDict, 'hydroRoundBreakdownTitle')}
            </div>
            <div className="flex flex-col gap-1.5">
              {roundResults.map((r) => (
                <div
                  key={r.round}
                  className="flex items-center justify-between rounded-[0.7rem] corner-squircle bg-surface-container-low px-2.5 py-2"
                >
                  <span className="text-[0.8rem] font-bold text-muted-foreground">
                    {tr(langDict, 'hydroRoundLabel', { round: r.round })}
                  </span>
                  <span className="flex items-center gap-2 text-[0.8rem] font-bold tabular-nums">
                    {config.hotDuration > 0 && (
                      <>
                        <span className="flex items-center gap-1 text-(--zen-phase-hot-line)">
                          <Flame size={13} />
                          {formatTimeDigital(r.hotDuration)}
                        </span>
                        <span className="text-foreground/30">|</span>
                      </>
                    )}
                    <span className="flex items-center gap-1 text-(--zen-phase-cold-line)">
                      <Snowflake size={13} />
                      {formatTimeDigital(r.coldDuration)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="w-full rounded-[1.05rem] corner-squircle border border-foreground/10 bg-card p-3">
          <div className="mb-2 text-[0.88rem] font-bold text-foreground">{tr(langDict, 'coldSensationTitle')}</div>
          <div className="grid grid-cols-2 gap-1.5">
            {SENSATION_OPTIONS.map((opt) => {
              const active = selectedSensations.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleSensation(opt.id)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-[0.6rem] corner-squircle border px-2.5 py-1.5 text-xs transition-all active:scale-95 ${
                    active
                      ? 'border-transparent bg-[var(--zen-verdigris-deep)] font-bold text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]'
                      : 'border-foreground/15 bg-foreground/5 font-medium text-foreground hover:bg-foreground/10'
                  }`}
                >
                  {active && <span aria-hidden="true">✓</span>}
                  <span>{opt.icon}</span>
                  <span>{tr(langDict, opt.labelKey)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full rounded-[1.05rem] corner-squircle border border-foreground/10 bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 text-[0.88rem] font-bold text-foreground">
              <Thermometer size={16} className="shrink-0 text-(--zen-phase-cold-line)" />
              <span>{tr(langDict, 'waterTempOptional')}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                className="flex size-8 items-center justify-center rounded-[0.6rem] corner-squircle border border-foreground/15 bg-foreground/5 text-base font-bold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
                onClick={handleDecreaseTemp}
              >
                -
              </button>
              <span className="min-w-8 text-center font-heading text-[1.1rem] font-bold tabular-nums text-(--zen-phase-cold-line)">
                {tempValue !== null ? tempValue : '--'}
              </span>
              <button
                type="button"
                onClick={handleToggleUnit}
                className="rounded-[0.5rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-phase-cold-1)_34%,transparent)] bg-(--zen-phase-cold-bg) px-1.5 py-1 text-[0.7rem] font-bold text-(--zen-phase-cold-fg)"
              >
                °{tempUnit}
              </button>
              <button
                type="button"
                className="flex size-8 items-center justify-center rounded-[0.6rem] corner-squircle border border-foreground/15 bg-foreground/5 text-base font-bold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
                onClick={handleIncreaseTemp}
              >
                +
              </button>
            </div>
          </div>
          {tempValue !== null && (
            <div className="mt-1 text-right">
              <button type="button" onClick={handleClearTemp} className="text-xs text-muted-foreground underline">
                {tr(langDict, 'clearTemp')}
              </button>
            </div>
          )}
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
          {tr(langDict, 'hydroNewSessionBtn')}
        </Button>
      </div>
    </div>
  );
}
