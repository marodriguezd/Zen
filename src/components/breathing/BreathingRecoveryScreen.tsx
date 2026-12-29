import { ArrowRight } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingPhasePills } from './BreathingPhasePills';
import { BreathingRecoverySteps } from './BreathingRecoverySteps';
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
  const { config, recoverySubPhase, recoveryDisplay, recoveryProgress, isPaused } = session;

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
    // flexible con huecos internos de 1rem y grupo de controles
    // anclado abajo (botón de salto sobre la fila de controles, 1rem
    // entre ellos, 1,5rem de aire inferior). La ronda vive en el badge
    // de la cabecera. Fuera justify-evenly.
    <div className="flex h-full flex-col items-center px-4 pt-2 pb-6">
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-4">
        {/* Phase kicker + Syne instruction (Neon parity, P6), same
            two-line header as the exercise screen in the recovery
            palette. The kicker carries the preview 05 literal
            («Respiración de recuperación», static key) and the
            sub-steps row of the same preview rides under the
            instruction (Neon re-audit fix, P6). */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <div
            className="text-[0.72rem] font-bold tracking-[0.22em] uppercase"
            style={{ color: 'var(--zen-phase-rec-line)' }}
          >
            {tr(langDict, 'kickerRecoveryBreathing')}
          </div>
          <div className="flex min-h-12 items-center justify-center text-center font-heading text-[1.3rem] leading-snug font-bold text-foreground">
            {instruction}
          </div>
          <BreathingRecoverySteps
            recoverySubPhase={recoverySubPhase}
            seconds={config.recoveryDurationSec || 15}
            langDict={langDict}
          />
        </div>

        {/* The hexagon component is untouched in behavior; its text
            phase indicator is hidden here (same scoped suppression the
            exercise screen uses) because the pills row below replaces
            it in this chrome. The stage class opts into the giant
            session size (hub.css). */}
        <div className="session-hex-stage my-6 [&_.sphere-phase-indicator]:[display:none]!">
          <BreathingSphere
            phase="recovery"
            scale={sphereScale}
            durationMs={duration}
            easing={easing}
            progress={recoveryProgress}
            counter={recoveryDisplay}
            sub={tr(langDict, 'hexSubSeconds')}
            isPulsing={recoverySubPhase === 'holding' && !isPaused}
          />
        </div>

        <BreathingPhasePills active="phaseRecovery" langDict={langDict} />
      </div>

      <div className="flex w-full max-w-[26rem] flex-col items-center gap-4">
        {/* Skip-recovery rides ABOVE the control row in the preview's
            grammar, as a full-width elevated neutral button. */}
        <button
          type="button"
          onClick={session.finishRecovery}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[1rem] corner-squircle border border-foreground/10 px-6 py-3 text-base font-semibold text-foreground transition-all active:scale-95"
          style={{ backgroundColor: 'var(--zen-bg-surface-3)' }}
        >
          {tr(langDict, 'skipRecoveryBtn')}
          <ArrowRight size={20} />
        </button>

        <BreathingSessionControls
          isPaused={isPaused}
          onTogglePause={session.togglePause}
          onReset={session.resetSession}
          onFinish={session.finishEarly}
          langDict={langDict}
        />
      </div>
    </div>
  );
}
