import { Timer, Wind, X, Zap } from 'lucide-react';
import { useState } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import {
  type BreathingHistoryEntry,
  breathingStreaks,
  clearBreathingHistory,
  loadBreathingHistory,
  removeBreathingSession,
} from './history';
import { formatTime, tr } from './text';
import type { BreathingSession } from './useBreathingSession';

function statusFor(retentionSeconds: number) {
  if (retentionSeconds >= 60) return { Icon: Zap, className: 'text-secondary' };
  if (retentionSeconds >= 30) return { Icon: Wind, className: 'text-primary' };
  return { Icon: Timer, className: 'text-tertiary' };
}

export function BreathingStatsScreen({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const [history, setHistory] = useState<BreathingHistoryEntry[]>(loadBreathingHistory);

  const { currentStreak, longestStreak } = breathingStreaks(history);
  const totalSessions = history.length;
  const totalRetentionTime = history.reduce((acc, s) => acc + s.retentionSeconds, 0);
  const averageRetention = totalSessions > 0 ? Math.round(totalRetentionTime / totalSessions) : 0;

  const handleDelete = (id: string) => {
    if (window.confirm(tr(langDict, 'confirmDelete'))) {
      removeBreathingSession(id);
      setHistory(loadBreathingHistory());
    }
  };

  const handleClearHistory = () => {
    if (window.confirm(tr(langDict, 'clear_history_confirm'))) {
      clearBreathingHistory();
      setHistory([]);
    }
  };

  const statCards = [
    { value: String(currentStreak), label: tr(langDict, 'currentStreak') },
    { value: String(longestStreak), label: tr(langDict, 'bestStreak') },
    { value: String(totalSessions), label: tr(langDict, 'totalSessions') },
    { value: formatTime(averageRetention), label: tr(langDict, 'averageRetention') },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-2.5 py-6">
        <h2 className="text-center font-heading text-2xl font-bold text-foreground">{tr(langDict, 'statsTitle')}</h2>

        <div className="grid grid-cols-2 gap-3">
          {statCards.map((card) => (
            <Card key={card.label} className="rounded-3xl glass">
              <CardContent className="flex flex-col items-center gap-1 pt-6">
                <span className="font-heading text-3xl font-bold text-primary">{card.value}</span>
                <span className="text-sm text-muted-foreground">{card.label}</span>
              </CardContent>
            </Card>
          ))}
        </div>

        <div>
          <h3 className="mb-3 text-lg font-semibold text-foreground">{tr(langDict, 'recentSessions')}</h3>
          {history.length === 0 ? (
            <p className="text-center text-foreground/70">{tr(langDict, 'noSessionsYet')}</p>
          ) : (
            <div className="flex flex-col gap-2">
              {history.slice(0, 10).map((entry) => {
                const { Icon, className } = statusFor(entry.retentionSeconds);
                const date = new Date(entry.date);
                return (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 rounded-full bg-current ${className}`} />
                      <Icon size={20} className={className} />
                      <div className="flex flex-col">
                        <span className="text-sm text-foreground">{date.toLocaleDateString()}</span>
                        <span className="text-xs text-foreground/70">
                          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                    <strong className="flex items-center gap-2 text-sm text-foreground">
                      <span>
                        {formatTime(entry.retentionSeconds)} ({entry.rounds}{' '}
                        {entry.rounds === 1 ? tr(langDict, 'roundSingular') : tr(langDict, 'roundsPlural')})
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
