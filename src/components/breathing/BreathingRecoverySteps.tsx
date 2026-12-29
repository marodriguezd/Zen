import { Fragment } from 'react';
import { tr } from './text';
import type { RecoverySubPhase } from './useBreathingSession';

// Recovery sub-steps row (approved preview 05, Neon re-audit fix
// P6): «Inhala… → Mantén {seconds}s → Suelta el aire…» under the
// instruction, driven by the session's existing recoverySubPhase —
// presentation only, it reads state and changes none. Grammar from
// the preview markup: completed steps carry a ✓ in the verdigris
// primary, the current step is strong in the recovery fg tone, and
// upcoming steps stay in the tertiary tone; 'idle' (recovery not
// started) leaves all three upcoming.
const STEP_ORDER: RecoverySubPhase[] = ['inhaling', 'holding', 'exhaling'];

export function BreathingRecoverySteps({
  recoverySubPhase,
  seconds,
  langDict,
}: {
  recoverySubPhase: RecoverySubPhase;
  seconds: number;
  langDict: Record<string, string>;
}) {
  const labels = [
    tr(langDict, 'recoveryStepInhale'),
    tr(langDict, 'recoveryStepHold', { seconds }),
    tr(langDict, 'recoveryStepRelease'),
  ];
  const activeIndex = STEP_ORDER.indexOf(recoverySubPhase);

  return (
    <div className="inline-flex items-center gap-1.5 text-[0.625rem]" style={{ color: 'var(--zen-text-tertiary)' }}>
      {labels.map((label, index) => (
        <Fragment key={STEP_ORDER[index]}>
          {index > 0 && <span aria-hidden="true">→</span>}
          {index < activeIndex ? (
            <span style={{ color: 'var(--zen-verdigris)' }}>✓ {label}</span>
          ) : index === activeIndex ? (
            <strong style={{ color: 'var(--zen-phase-rec-fg)' }}>{label}</strong>
          ) : (
            <span>{label}</span>
          )}
        </Fragment>
      ))}
    </div>
  );
}
