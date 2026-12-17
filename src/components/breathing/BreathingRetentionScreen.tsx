import { Trophy } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingSessionControls } from './BreathingSessionControls';
import { formatTimeDigital, tr } from './text';
import type { BreathingSession } from './useBreathingSession';

export function BreathingRetentionScreen({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { config, currentRound, retentionTime, isPaused, isNewPb } = session;
  const target = config.targetRetentionSec;
  const targetReached = target > 0 && retentionTime >= target;

  return (
    <div className="flex h-full flex-col items-center justify-evenly px-4 py-6">
      <div className="text-sm font-semibold tracking-wide text-muted-foreground">
        {tr(langDict, 'roundInfo', { current: currentRound, total: config.rounds === 11 ? '∞' : config.rounds })}
      </div>

      <div className="text-center text-lg font-medium text-secondary">{tr(langDict, 'retentionInstruction')}</div>

      {isNewPb && (
        <div className="flex items-center justify-center gap-1.5 rounded-full border border-tertiary bg-tertiary/15 px-3 py-1 text-xs font-bold tracking-wide text-tertiary shadow-[0_0_14px] shadow-tertiary/40">
          <Trophy size={16} />
          <span>{tr(langDict, 'newPersonalBest')}</span>
        </div>
      )}

      {target > 0 && (
        <div
          className={`flex items-center justify-center gap-1.5 text-sm font-semibold ${
            targetReached ? 'text-tertiary' : 'text-muted-foreground'
          }`}
        >
          {targetReached
            ? `🎯 ${tr(langDict, 'targetReachedNotice')}`
            : `${tr(langDict, 'targetGoalLabel')}: ${target}s`}
        </div>
      )}

      <div aria-live="polite">
        <BreathingSphere
          phase="retention"
          scale={isPaused ? 1.0 : 1.05}
          isPulsing={!isPaused}
          progress={target > 0 ? Math.min(100, Math.round((retentionTime / target) * 100)) : 0}
          durationMs={800}
          onClick={session.finishRetention}
          counter={formatTimeDigital(retentionTime)}
        />
      </div>

      <div className="text-center text-sm text-muted-foreground">{tr(langDict, 'tapInstruction')}</div>

      <div className="flex items-center justify-center gap-4">
        <BreathingSessionControls
          isPaused={isPaused}
          onTogglePause={session.togglePause}
          onReset={session.resetSession}
          onFinish={session.finishEarly}
          langDict={langDict}
        />
      </div>

      <button
        type="button"
        onClick={session.finishRetention}
        className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        {tr(langDict, 'inhaleAndRecoverBtn')}
      </button>
    </div>
  );
}
