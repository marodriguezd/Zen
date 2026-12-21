import { Flame, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { updateBreathingSession as updateStoreSession } from '../../services/zenStore';
import { RoundRetentionBarChart } from '../RoundRetentionBarChart';
import { Button } from '../ui/button';
import { breathingStreaks, loadBreathingHistory, updateBreathingSession } from './history';
import { formatTime, tr } from './text';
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

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 px-2.5 py-6">
        <h2 className="text-2xl font-bold text-foreground">{tr(langDict, 'resultsTitle')}</h2>

        <div className="w-full text-center">
          <p className="mb-1 text-lg text-foreground">
            {tr(langDict, 'totalSessionLabel')}: <strong>{formatTime(totalSessionTime)}</strong>
          </p>
          <p className="mb-1 text-base text-foreground/90">
            {tr(langDict, 'totalRetentionLabel')}: <strong>{formatTime(totalRetentionTime)}</strong>
          </p>
          <p className="mb-2 text-base text-foreground/80">
            {tr(langDict, 'averageRetentionLabel')}: <strong>{formatTime(averageRetentionTime)}</strong>
          </p>

          {roundResults.length > 0 && (
            <div className="mx-auto my-4 w-full max-w-[340px]">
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
            </div>
          )}

          <div className="mx-auto my-5 w-full max-w-[360px] rounded-3xl border border-foreground/10 bg-card/70 p-3.5 text-center backdrop-blur-xl">
            <div className="mb-2.5 flex items-center justify-center gap-1.5 text-sm font-semibold text-secondary">
              <Sparkles size={16} />
              <span>{tr(langDict, 'sensationTitle')}</span>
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
                        ? 'border border-primary bg-primary/20 font-bold text-primary'
                        : 'border border-foreground/10 bg-foreground/5 font-medium text-muted-foreground'
                    }`}
                  >
                    <span>{opt.icon}</span>
                    <span>{tr(langDict, `sensation_${opt.id}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="my-1 flex items-center justify-center gap-2 text-base text-primary">
            <Flame size={18} /> {tr(langDict, 'currentStreak')}: {streaks.currentStreak}
          </p>
          <p className="my-1 flex items-center justify-center gap-2 text-sm text-foreground">
            <Trophy size={16} /> {tr(langDict, 'bestStreak')}: {streaks.longestStreak}
          </p>
        </div>

        <Button type="button" size="pill" onClick={session.resetSession}>
          {tr(langDict, 'newSessionBtn')}
        </Button>
      </div>
    </div>
  );
}
