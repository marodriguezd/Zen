import { Flame, Snowflake, Sparkles, Thermometer, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateColdSession } from '../../services/zenStore';
import { Button } from '../ui/button';
import { hydroStreaks, loadHydroHistory, updateHydroSession } from './history';
import { formatTime, formatTimeDigital, tr } from './text';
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

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-2.5 py-6">
        <h2 className="text-2xl font-bold text-foreground">{tr(langDict, 'hydroResultsTitle')}</h2>

        <div className="w-full text-center">
          <p className="mb-1 text-lg text-foreground">
            {tr(langDict, 'hydroTotalTimeLabel')}: <strong>{formatTime(totalTime)}</strong>
          </p>
          <p className="mb-1 text-base text-secondary">
            {tr(langDict, 'hydroTotalColdTimeLabel')}: <strong>{formatTime(totalColdTime)}</strong>
          </p>
          <p className="mb-2 text-base text-foreground/80">
            {tr(langDict, 'hydroAverageLabel')}: <strong>{formatTime(averageColdTime)}</strong>
          </p>

          {roundResults.length > 0 && (
            <div className="mx-auto my-5 w-full max-w-[340px] rounded-3xl border border-foreground/10 bg-card/70 p-4 text-left backdrop-blur-xl">
              {roundResults.map((r) => (
                <div
                  key={r.round}
                  className="flex items-center justify-between border-b border-foreground/10 py-1.5 last:border-b-0"
                >
                  <span className="text-sm text-foreground/80">
                    {tr(langDict, 'hydroRoundLabel', { round: r.round })}:
                  </span>
                  <span className="flex items-center gap-1 text-sm font-semibold text-foreground">
                    {config.hotDuration > 0 && (
                      <>
                        <Flame size={14} className="text-tertiary" /> {formatTimeDigital(r.hotDuration)} |{' '}
                      </>
                    )}
                    <span className="flex items-center gap-1">
                      <Snowflake size={14} className="text-secondary" /> {formatTimeDigital(r.coldDuration)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mx-auto my-5 w-full max-w-[360px] rounded-3xl border border-foreground/10 bg-card/70 p-3.5 text-center backdrop-blur-xl">
            <div className="mb-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold text-secondary">
              <Sparkles size={16} />
              <span>{tr(langDict, 'coldSensationTitle')}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SENSATION_OPTIONS.map((opt) => {
                const active = selectedSensations.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleSensation(opt.id)}
                    className={`inline-flex items-center gap-1.5 rounded-[0.55rem] corner-squircle px-2.5 py-1 text-xs transition-all ${
                      active
                        ? 'border border-secondary bg-secondary/20 font-bold text-secondary'
                        : 'border border-foreground/10 bg-foreground/5 font-medium text-muted-foreground'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span>{tr(langDict, opt.labelKey)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-auto my-5 w-full max-w-[340px] rounded-3xl border border-foreground/10 bg-card/70 p-3.5 text-center backdrop-blur-xl">
            <div className="mb-2 flex items-center justify-center gap-1.5 text-sm font-semibold text-secondary">
              <Thermometer size={16} />
              <span>{tr(langDict, 'waterTempOptional')}</span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-3">
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-[0.75rem] corner-squircle border border-foreground/15 bg-foreground/5 text-lg text-foreground transition-all hover:bg-foreground/10 active:scale-95"
                onClick={handleDecreaseTemp}
              >
                -
              </button>
              <div className="flex min-w-20 items-center justify-center gap-1.5">
                <span className="text-2xl font-extrabold text-foreground">{tempValue !== null ? tempValue : '--'}</span>
                <button
                  type="button"
                  onClick={handleToggleUnit}
                  className="rounded-lg corner-squircle border border-foreground/20 bg-foreground/10 px-1.5 py-1 text-xs font-bold text-secondary"
                >
                  °{tempUnit}
                </button>
              </div>
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-[0.75rem] corner-squircle border border-foreground/15 bg-foreground/5 text-lg text-foreground transition-all hover:bg-foreground/10 active:scale-95"
                onClick={handleIncreaseTemp}
              >
                +
              </button>
            </div>
            {tempValue !== null && (
              <button
                type="button"
                onClick={handleClearTemp}
                className="mt-1.5 text-xs text-muted-foreground underline"
              >
                {tr(langDict, 'clearTemp')}
              </button>
            )}
          </div>

          <p className="my-1 flex items-center justify-center gap-2 text-base text-tertiary">
            <Flame size={18} /> {tr(langDict, 'currentStreak')}: {streaks.currentStreak}
          </p>
          <p className="my-1 flex items-center justify-center gap-2 text-sm text-foreground">
            <Trophy size={16} /> {tr(langDict, 'bestStreak')}: {streaks.longestStreak}
          </p>
        </div>

        <Button type="button" size="pill" onClick={session.resetSession}>
          {tr(langDict, 'hydroNewSessionBtn')}
        </Button>
      </div>
    </div>
  );
}
