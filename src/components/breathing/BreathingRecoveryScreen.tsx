import { ArrowRight } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingPhasePills } from './BreathingPhasePills';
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
    // Ritmo vertical de sesión (la misma escala declarada en
    // BreathingExerciseScreen): grupo central centrado en el espacio
    // flexible con huecos internos de 1rem y grupo de controles anclado
    // abajo (1rem entre controles y botón de salto, 1,5rem de aire
    // inferior). Fuera justify-evenly.
    <div className="flex h-full flex-col items-center px-4 pt-2 pb-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="text-sm font-semibold tracking-wide text-muted-foreground">
          {tr(langDict, 'roundInfo', { current: currentRound, total: config.rounds === 11 ? '∞' : config.rounds })}
        </div>

        <div className="flex min-h-12 items-center justify-center text-center text-lg font-medium text-primary">
          {instruction}
        </div>

        {/* The hexagon component is untouched; its text phase indicator is
            hidden here (same scoped suppression the exercise screen uses)
            because the pills row below replaces it in this chrome. */}
        <div className="my-4 [&_.sphere-phase-indicator]:[display:none]!">
          <BreathingSphere
            phase="recovery"
            scale={sphereScale}
            durationMs={duration}
            easing={easing}
            progress={recoveryProgress}
            counter={recoveryDisplay}
            isPulsing={recoverySubPhase === 'holding' && !isPaused}
          />
        </div>

        <BreathingPhasePills active="phaseRecovery" langDict={langDict} />
      </div>

      <div className="flex flex-col items-center gap-4">
        <BreathingSessionControls
          isPaused={isPaused}
          onTogglePause={session.togglePause}
          onReset={session.resetSession}
          onFinish={session.finishEarly}
          langDict={langDict}
        />

        <button
          type="button"
          onClick={session.finishRecovery}
          className="inline-flex items-center gap-2 rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 px-6 py-3 text-base font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          {tr(langDict, 'skipRecoveryBtn')}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
