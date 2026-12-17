import { ArrowRight } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingSessionControls } from './BreathingSessionControls';
import { getConfigTimings } from './config';
import { tr } from './text';
import type { BreathingSession } from './useBreathingSession';

// Phase pills (1.2.2 design line): the hexagon's built-in text indicator
// restyled as pills. The active phase keeps today's treatment — its phase
// color at full weight with a filled dot; the others stay muted with a
// hollow dot. Colors are the same tokens the indicator uses today.
const PHASE_PILLS = [
  { key: 'phaseBreathing', color: 'var(--zen-warm-amber)' },
  { key: 'phaseRetention', color: 'var(--zen-primary-cyan)' },
  { key: 'phaseRecovery', color: 'var(--zen-success-green)' },
] as const;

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

      {/* The hexagon component is untouched; its text phase indicator is
          hidden here (same scoped suppression the hub hero uses) because
          the pills row below replaces it in this chrome. */}
      <div className="[&_.sphere-phase-indicator]:[display:none]!">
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
      </div>

      <div className="flex items-center justify-center gap-2">
        {PHASE_PILLS.map((pill) => {
          const active = pill.key === 'phaseBreathing';
          return (
            <span
              key={pill.key}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] uppercase tracking-[0.09em]"
              style={
                active
                  ? { borderColor: pill.color, color: pill.color, fontWeight: 800 }
                  : {
                      borderColor: 'var(--zen-text-tertiary)',
                      color: 'var(--zen-text-tertiary)',
                      fontWeight: 500,
                      opacity: 0.75,
                    }
              }
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={active ? { backgroundColor: pill.color } : { border: '1.5px solid var(--zen-text-tertiary)' }}
              />
              {tr(langDict, pill.key)}
            </span>
          );
        })}
      </div>

      <BreathingSessionControls
        isPaused={isPaused}
        onTogglePause={session.togglePause}
        onReset={session.resetSession}
        onFinish={session.finishEarly}
        langDict={langDict}
      />

      <button
        type="button"
        onClick={session.skipToRetention}
        className="inline-flex items-center gap-2 rounded-full border border-foreground/15 bg-foreground/5 px-6 py-3 text-base font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
      >
        {tr(langDict, 'skipToRetentionBtn')}
        <ArrowRight size={20} />
      </button>
    </div>
  );
}
