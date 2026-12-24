import { ArrowRight } from 'lucide-react';
import { BreathingSphere } from '../BreathingSphere';
import { BreathingPhasePills } from './BreathingPhasePills';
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
    // Ritmo vertical de sesión (escala de espaciado de la casa, compartida
    // por las tres pantallas de respiración): la pantalla se compone en
    // dos grupos, nunca en un reparto del alto disponible (fuera
    // justify-evenly). Grupo central — ronda, instrucción, visual y chips
    // de fase — centrado en el espacio flexible con huecos internos de
    // 1rem; la visual lleva además 1rem de margen vertical propio (my-4):
    // el hexágono se hincha hasta ×1,35 al inspirar y el transform no
    // reserva sitio, así que ese margen es el colchón que impide que el
    // hinchado se coma la instrucción o las cápsulas de fase (petición de
    // Miguel sobre la 1.3.0, 24 dic 2026). Grupo de controles — controles
    // y botón de salto, 1rem entre ellos — anclado abajo con 1,5rem de
    // aire inferior. El sobrante lo absorbe el flex-1 del grupo central,
    // no se reparte entre secciones.
    <div className="flex h-full flex-col items-center px-4 pt-2 pb-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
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
        <div className="my-4 [&_.sphere-phase-indicator]:[display:none]!">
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

        <BreathingPhasePills active="phaseBreathing" langDict={langDict} />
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
          onClick={session.skipToRetention}
          className="inline-flex items-center gap-2 rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 px-6 py-3 text-base font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          {tr(langDict, 'skipToRetentionBtn')}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
