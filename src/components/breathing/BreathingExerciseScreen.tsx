import { SkipForward } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingSessionControls } from './BreathingSessionControls';
import { getConfigTimings } from './config';
import { tr } from './text';
import type { BreathingSession } from './useBreathingSession';

export function BreathingExerciseScreen({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { config, currentRound, currentBreath, breathSubPhase, isPaused } = session;
  const timings = getConfigTimings(config);

  let scale = 1.0;
  let duration = 300;
  let easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  if (isPaused) {
    scale = breathSubPhase === 'inhale' ? 1.25 : 0.95;
    duration = 0;
  } else if (breathSubPhase === 'inhale') {
    scale = 1.35;
    duration = timings.inhale;
    easing = 'cubic-bezier(0.25, 0.1, 0.25, 1)';
  } else if (breathSubPhase === 'exhale') {
    scale = 0.92;
    duration = timings.exhale;
    easing = 'cubic-bezier(0.4, 0, 0.6, 1)';
  }

  const isLastBreath = currentBreath === config.breaths;
  const progressPercent = Math.min(100, Math.max(0, (currentBreath / config.breaths) * 100));

  const instruction = isLastBreath
    ? tr(langDict, breathSubPhase === 'inhale' ? 'lastBreathInhale' : 'lastBreathExhale')
    : breathSubPhase === 'inhale'
      ? tr(langDict, 'breatheIn')
      : breathSubPhase === 'exhale'
        ? tr(langDict, 'letGo')
        : tr(langDict, 'exerciseInstruction', { count: config.breaths });

  return (
    <div className="flex h-full flex-col items-center justify-evenly px-4 py-6">
      <div className="text-sm font-semibold tracking-wide text-muted-foreground">
        {tr(langDict, 'roundInfo', { current: currentRound, total: config.rounds === 11 ? '∞' : config.rounds })}
      </div>

      <div
        aria-live="polite"
        className="flex min-h-12 items-center justify-center text-center text-lg font-medium text-foreground"
      >
        {instruction}
      </div>

      <BreathingSphere
        phase="breathing"
        scale={scale}
        durationMs={duration}
        easing={easing}
        progress={progressPercent}
        isLastBreath={isLastBreath}
        counter={currentBreath}
        id="exerciseHexagon"
        onClick={session.togglePause}
      />

      <div className="flex items-center justify-center gap-4">
        <BreathingSessionControls
          isPaused={isPaused}
          onTogglePause={session.togglePause}
          onReset={session.resetSession}
          langDict={langDict}
        />
        <button
          type="button"
          title={tr(langDict, 'skipToRetentionBtn')}
          aria-label={tr(langDict, 'skipToRetentionBtn')}
          onClick={session.skipToRetention}
          className="rounded-full border border-foreground/15 bg-foreground/5 p-3 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          <SkipForward size={22} />
        </button>
      </div>

      <button
        type="button"
        onClick={session.skipToRetention}
        className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        {tr(langDict, 'skipToRetentionBtn')}
      </button>
    </div>
  );
}
