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
  const { config, currentBreath, breathSubPhase, isPaused } = session;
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

  // Kicker literal of the approved preview (Neon re-audit fix, P6):
  // «Fase 1 · Inhalación profunda», switching to «Fase 1 · Preparando
  // apnea» on the last breath — the same state that already switches
  // the kicker color to the last-breath line tone below. Composed
  // from the phase-number key and the subphase key, per language.
  const kicker = `${tr(langDict, 'kickerPhaseNumber', { n: 1 })} · ${tr(
    langDict,
    isLastBreath ? 'kickerSubPreparingApnea' : 'kickerSubDeepInhalation',
  )}`;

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
    // justify-evenly). Grupo central — instrucción, visual y pastillas
    // de fase — centrado en el espacio flexible con huecos internos de
    // 1rem; la visual reserva además su aire vertical en hub.css
    // (.session-hex-stage): el hexágono gigante de la paridad Neon
    // (64 % del ancho) se hincha hasta ×1,35 al inspirar, el anillo y
    // su sombra pintan más allá de la caja y el transform no reserva
    // sitio, así que ese margen proporcional a la caja es el colchón
    // que impide que lo pintado se coma la instrucción o las pastillas
    // de fase (criterio de la 1.3.1, con el margen crecido al paso del
    // nuevo tamaño; medido en la re-auditoría Neon, D1).
    // La ronda vive ahora en el badge de la cabecera (gramática de la
    // preview). Grupo de controles — botón de salto y fila de controles,
    // 1rem entre ellos — anclado abajo con 1,5rem de aire inferior. El
    // sobrante lo absorbe el flex-1 del grupo central, no se reparte
    // entre secciones.
    <div className="flex h-full flex-col items-center px-4 pt-2 pb-6">
      <div className="flex w-full flex-1 flex-col items-center justify-center gap-4">
        {/* Phase kicker + Syne instruction (Neon parity, P6): the
            preview's two-line header — the composed phase/subphase
            literal as a letterspaced kicker in the phase line color
            (last breath: its own line tone) over the instruction set
            as a Syne headline. */}
        <div className="flex flex-col items-center gap-1.5 text-center">
          <div
            className="text-[0.72rem] font-bold tracking-[0.22em] uppercase"
            style={{ color: isLastBreath ? 'var(--zen-phase-last-line)' : 'var(--zen-phase-breath-line)' }}
          >
            {kicker}
          </div>
          <div
            aria-live="polite"
            className="flex min-h-12 items-center justify-center font-heading text-[1.75rem] leading-tight font-bold text-foreground"
          >
            {instruction}
          </div>
        </div>

        {/* The hexagon component is untouched in behavior; its text
            phase indicator is hidden here (same scoped suppression the
            hub hero uses) because the pills row below replaces it in
            this chrome. The stage class opts into the giant session
            size (hub.css). */}
        <div className="session-hex-stage [&_.sphere-phase-indicator]:[display:none]!">
          <BreathingSphere
            phase="breathing"
            scale={scale}
            durationMs={duration}
            easing={easing}
            progress={progressPercent}
            isLastBreath={isLastBreath}
            counter={currentBreath}
            sub={tr(langDict, 'hexSubOfTotal', { total: config.breaths })}
            id="exerciseHexagon"
            onClick={session.togglePause}
          />
        </div>

        <BreathingPhasePills active="phaseBreathing" langDict={langDict} />
      </div>

      <div className="flex w-full max-w-[26rem] flex-col items-center gap-4">
        {/* Skip-to-apnea rides ABOVE the control row in the preview's
            grammar, as a full-width tonal button in the target phase's
            palette (it anticipates the cyan it jumps to). */}
        <button
          type="button"
          onClick={session.skipToRetention}
          className="inline-flex w-full items-center justify-center gap-2 rounded-[1rem] corner-squircle border px-6 py-3 text-base font-semibold transition-all active:scale-95"
          style={{
            backgroundColor: 'var(--zen-phase-apnea-bg)',
            color: 'var(--zen-phase-apnea-fg)',
            borderColor: 'color-mix(in srgb, var(--zen-phase-apnea-line) 34%, transparent)',
          }}
        >
          {tr(langDict, 'skipToRetentionBtn')}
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
