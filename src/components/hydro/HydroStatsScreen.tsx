import { Droplet, Snowflake, Timer, X } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import {
  clearHydroHistory,
  type HydroHistoryEntry,
  hydroStreaks,
  loadHydroHistory,
  removeHydroSession,
} from './history';
import { formatTime, tr } from './text';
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

  const statCards = [
    { value: String(currentStreak), label: tr(langDict, 'currentStreak') },
    { value: String(longestStreak), label: tr(langDict, 'bestStreak') },
    { value: String(totalSessions), label: tr(langDict, 'hydroTotalSessions') },
    { value: formatTime(averageCold), label: tr(langDict, 'hydroAverageCold') },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-2.5 py-6">
        <h2 className="text-center font-heading text-2xl font-bold text-foreground">
          {tr(langDict, 'hydroStatsTitle')}
        </h2>

        <div className="grid grid-cols-2 gap-3">
          {statCards.map((card) => (
            <Card key={card.label} className="rounded-3xl glass">
              <CardContent className="flex flex-col items-center gap-1 pt-6">
                <span className="text-3xl font-bold text-primary">{card.value}</span>
                <span className="text-sm text-muted-foreground">{card.label}</span>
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
                    className="flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                      <span style={{ color }}>
                        <Icon size={20} />
                      </span>
                      <div className="flex flex-col">
                        <span className="text-sm text-foreground">{date.toLocaleDateString()}</span>
                        <span className="text-xs text-foreground/70">
                          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                    <strong className="flex items-center gap-2 text-sm text-foreground">
                      <span>
                        {formatTime(entry.totalColdTime)} ({entry.rounds}{' '}
                        {entry.rounds === 1 ? tr(langDict, 'hydroRoundSingular') : tr(langDict, 'hydroRoundsPlural')})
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
          <Button
            type="button"
            variant="outline"
            size="pill"
            className="border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 hover:text-destructive"
            onClick={handleClearHistory}
            disabled={history.length === 0}
          >
            {tr(langDict, 'clear_history_button')}
          </Button>
          <Button type="button" variant="outline" size="pill" onClick={session.hideStats}>
            {tr(langDict, 'backBtn')}
          </Button>
        </div>
      </div>
    </div>
  );
}
