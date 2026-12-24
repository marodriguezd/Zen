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
    // Ritmo vertical de sesión (la misma escala declarada en
    // BreathingExerciseScreen): grupo central centrado en el espacio
    // flexible con huecos internos de 1rem — aquí incluye la insignia de
    // récord y la meta cuando aparecen, sin que eso reabra el reparto —
    // y grupo de controles anclado abajo (1rem entre controles y botón de
    // salto, 1,5rem de aire inferior). Fuera justify-evenly.
    <div className="flex h-full flex-col items-center px-4 pt-2 pb-6">
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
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
        <div aria-live="polite" className="my-4 [&_.sphere-phase-indicator]:[display:none]!">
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
          onClick={session.finishRetention}
          className="inline-flex items-center gap-2 rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 px-6 py-3 text-base font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          {tr(langDict, 'inhaleAndRecoverBtn')}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
}
