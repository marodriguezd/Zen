import { ArrowRight, Trophy } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingPhasePills } from './BreathingPhasePills';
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

      {/* The hexagon component is untouched; its text phase indicator is
          hidden here (same scoped suppression the exercise screen uses)
          because the pills row below replaces it in this chrome. */}
      <div aria-live="polite" className="[&_.sphere-phase-indicator]:[display:none]!">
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

      <BreathingPhasePills active="phaseRetention" langDict={langDict} />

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
        className="inline-flex items-center gap-2 rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 px-6 py-3 text-base font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
      >
        {tr(langDict, 'inhaleAndRecoverBtn')}
        <ArrowRight size={20} />
      </button>
    </div>
  );
}
