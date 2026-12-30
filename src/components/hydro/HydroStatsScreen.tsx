import { Droplet, Snowflake, Timer, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { formatTimeSeconds } from '../../hooks/useZenStats';
import { platformStorage } from '../../platform/storage';
import { normalizeLanguage } from '../../translations';
import { TimeFigure } from '../TimeFigure';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import {
  clearHydroHistory,
  type HydroHistoryEntry,
  hydroStreaks,
  loadHydroHistory,
  removeHydroSession,
} from './history';
import { tr } from './text';
import type { HydroSession } from './useHydroSession';

function statusFor(totalColdTime: number) {
  if (totalColdTime >= 180) return { Icon: Snowflake, color: '#4ec784' };
  if (totalColdTime >= 60) return { Icon: Droplet, color: '#6caef2' };
  return { Icon: Timer, color: 'var(--color-accent)' };
}

export function HydroStatsScreen({ session, langDict }: { session: HydroSession; langDict: Record<string, string> }) {
  const [history, setHistory] = useState<HydroHistoryEntry[]>(loadHydroHistory);

  const { currentStreak, longestStreak } = hydroStreaks(history);
  const totalSessions = history.length;
  const totalColdTime = history.reduce((acc, s) => acc + s.totalColdTime, 0);
  const averageCold = totalSessions > 0 ? Math.round(totalColdTime / totalSessions) : 0;

  // Dates follow the app language, not the system locale — the same
  // activeLocale pattern Progress/Dashboard already use; inside the
  // modules the stored language is the source (as in config.ts).
  const savedLang = platformStorage.getItem('zen_language');
  const activeLocale = savedLang ? normalizeLanguage(savedLang) : 'es';

  const handleDelete = (id: string) => {
    if (window.confirm(tr(langDict, 'hydroConfirmDelete'))) {
      removeHydroSession(id);
      setHistory(loadHydroHistory());
    }
  };

  const handleClearHistory = () => {
    if (window.confirm(tr(langDict, 'hydroClearHistoryConfirm'))) {
      clearHydroHistory();
      setHistory([]);
    }
  };

  // KPI grammar of the approved preview (screen 11): label above, Syne
  // figure below, one domain colour per metric. The average renders
  // through TimeFigure so its unit drops to the small body-font
  // sub-label, like the hub/Progress figures (audit D9/N7).
  const statCards: { value: ReactNode; valueClassName: string; label: string }[] = [
    { value: String(currentStreak), valueClassName: 'text-[var(--zen-amber)]', label: tr(langDict, 'currentStreak') },
    { value: String(longestStreak), valueClassName: 'text-primary', label: tr(langDict, 'bestStreak') },
    { value: String(totalSessions), valueClassName: 'text-foreground', label: tr(langDict, 'hydroTotalSessions') },
    {
      value: <TimeFigure seconds={averageCold} />,
      valueClassName: 'text-[var(--zen-phase-cold-line)]',
      label: tr(langDict, 'hydroAverageCold'),
    },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-2.5 py-6">
        <h2 className="text-center font-heading text-2xl font-bold text-foreground">
          {tr(langDict, 'hydroStatsTitle')}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          {statCards.map((card) => (
            <Card key={card.label} size="sm" className="rounded-2xl corner-squircle">
              <CardContent className="flex flex-col items-start gap-0.5">
                <span className="text-xs text-muted-foreground">{card.label}</span>
                <span
                  className={`font-heading text-[1.2rem] leading-tight font-bold tabular-nums ${card.valueClassName}`}
                >
                  {card.value}
                </span>
              </CardContent>
            </Card>
          ))}
        </div>

        <div>
          <h3 className="mb-3 text-lg font-semibold text-foreground">{tr(langDict, 'hydroRecentSessions')}</h3>
          {history.length === 0 ? (
            <p className="text-center text-foreground/70">{tr(langDict, 'hydroNoSessionsYet')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {history.map((entry) => {
                const { Icon, color } = statusFor(entry.totalColdTime);
                const date = new Date(entry.date);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-[0.8rem] corner-squircle border border-foreground/10 bg-card px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span style={{ color }}>
                        <Icon size={20} />
                      </span>
                      <span className="text-sm text-foreground">
                        {date.toLocaleDateString(activeLocale, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <strong className="flex items-center gap-2 text-sm text-foreground">
                      <span className="text-[var(--zen-phase-cold-fg)]">
                        {formatTimeSeconds(entry.totalColdTime)} · {entry.rounds}{' '}
                        {entry.rounds === 1 ? tr(langDict, 'hydroRoundSingular') : tr(langDict, 'hydroRoundsPlural')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        title={tr(langDict, 'delete')}
                        className="flex p-0.5 text-destructive"
                      >
                        <X size={18} />
                      </button>
                    </strong>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-auto flex justify-center gap-2.5">
          {/* Footer pair of the preview (screens 07/11): the destructive
              action in the coral tonal pair — the same recipe as Hydro's
              «Finalizar» and the exit modal's «Salir» — and «Volver» on
              the elevated surface. */}
          <Button
            type="button"
            size="pill"
            className="hover:brightness-110"
            style={{
              backgroundColor: 'var(--zen-error-bg)',
              color: 'var(--zen-error-fg)',
              borderColor: 'color-mix(in srgb, var(--zen-error) 34%, transparent)',
            }}
            onClick={handleClearHistory}
            disabled={history.length === 0}
          >
            {tr(langDict, 'clear_history_button')}
          </Button>
          <Button
            type="button"
            size="pill"
            className="text-foreground hover:brightness-110"
            style={{ backgroundColor: 'var(--zen-bg-surface-2)' }}
            onClick={session.hideStats}
          >
            {tr(langDict, 'backBtn')}
          </Button>
        </div>
      </div>
    </div>
  );
}
