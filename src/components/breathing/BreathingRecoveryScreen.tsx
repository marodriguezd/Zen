import { BreathingSphere } from '../BreathingSphere';
import { BreathingSessionControls } from './BreathingSessionControls';
import { tr } from './text';
import type { BreathingSession } from './useBreathingSession';

export function BreathingRecoveryScreen({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { config, currentRound, recoverySubPhase, recoveryDisplay, recoveryProgress, isPaused } = session;

  const instruction =
    recoverySubPhase === 'inhaling'
      ? tr(langDict, 'inhaleInstruction')
      : recoverySubPhase === 'holding'
        ? tr(langDict, 'holdAirSecondsInstruction', { seconds: config.recoveryDurationSec || 15 })
        : recoverySubPhase === 'exhaling'
          ? tr(langDict, 'releaseAirInstruction')
          : '';

  let sphereScale = 1.0;
  let duration = 300;
  let easing = 'cubic-bezier(0.4, 0, 0.2, 1)';
  if (isPaused) {
    sphereScale = recoverySubPhase === 'holding' ? 1.35 : 1.1;
    duration = 0;
  } else if (recoverySubPhase === 'inhaling') {
    sphereScale = 1.35;
    duration = 3000;
    easing = 'ease-out';
  } else if (recoverySubPhase === 'holding') {
    sphereScale = 1.35;
    duration = 0;
  } else if (recoverySubPhase === 'exhaling') {
    sphereScale = 0.95;
    duration = 3000;
    easing = 'ease-in';
  }

  return (
    <div className="flex h-full flex-col items-center justify-evenly px-4 py-6">
      <div className="text-sm font-semibold tracking-wide text-muted-foreground">
        {tr(langDict, 'roundInfo', { current: currentRound, total: config.rounds === 11 ? '∞' : config.rounds })}
      </div>

      <div className="flex min-h-12 items-center justify-center text-center text-lg font-medium text-primary">
        {instruction}
      </div>

      <BreathingSphere
        phase="recovery"
        scale={sphereScale}
        durationMs={duration}
        easing={easing}
        progress={recoveryProgress}
        counter={recoveryDisplay}
        isPulsing={recoverySubPhase === 'holding' && !isPaused}
      />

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
        onClick={session.finishRecovery}
        className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
      >
        {tr(langDict, 'skipRecoveryBtn')}
      </button>
    </div>
  );
}
