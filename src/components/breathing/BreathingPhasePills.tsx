import { tr } from './text';

// Phase pills (Neon parity, P6): the preview's `z-chip sq` grammar —
// squircle chips in an equal 3-column grid, never outline capsules.
// The active phase wears its tonal container (phase bg + line-tinted
// border + phase fg text, filled dot in the line color); a completed
// phase stays on the monolith with a check in its own phase accent; an
// upcoming phase stays on the monolith, muted. All colors are the
// --zen-phase-* tokens (tokens.css), the same palettes the hexagon
// paints. Shared by the exercise, retention and recovery screens so
// the three phases of a session always wear the same indicator.
const PHASE_PILLS = [
  {
    key: 'phaseBreathing',
    bg: 'var(--zen-phase-breath-bg)',
    fg: 'var(--zen-phase-breath-fg)',
    line: 'var(--zen-phase-breath-line)',
  },
  {
    key: 'phaseRetention',
    bg: 'var(--zen-phase-apnea-bg)',
    fg: 'var(--zen-phase-apnea-fg)',
    line: 'var(--zen-phase-apnea-line)',
  },
  {
    key: 'phaseRecovery',
    bg: 'var(--zen-phase-rec-bg)',
    fg: 'var(--zen-phase-rec-fg)',
    line: 'var(--zen-phase-rec-line)',
  },
] as const;

export type BreathingPhaseKey = (typeof PHASE_PILLS)[number]['key'];

export function BreathingPhasePills({
  active,
  langDict,
}: {
  active: BreathingPhaseKey;
  langDict: Record<string, string>;
}) {
  const activeIndex = PHASE_PILLS.findIndex((pill) => pill.key === active);
  return (
    <div className="grid w-full max-w-[26rem] grid-cols-3 gap-1.5">
      {PHASE_PILLS.map((pill, index) => {
        const isActive = pill.key === active;
        const isDone = index < activeIndex;
        return (
          <span
            key={pill.key}
            className="inline-flex items-center justify-center gap-1.5 rounded-[0.7rem] corner-squircle border px-2 py-2 text-[0.72rem] uppercase tracking-[0.09em]"
            style={
              isActive
                ? {
                    backgroundColor: pill.bg,
                    borderColor: pill.line,
                    color: pill.fg,
                    fontWeight: 800,
                  }
                : {
                    backgroundColor: 'var(--zen-bg-surface-1)',
                    borderColor: 'rgba(255, 255, 255, 0.07)',
                    color: isDone ? pill.line : 'var(--zen-text-tertiary)',
                    fontWeight: isDone ? 700 : 500,
                  }
            }
          >
            {isActive ? (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: pill.line }} />
            ) : isDone ? (
              <span aria-hidden="true" className="shrink-0 text-[0.8rem] leading-none">
                ✓
              </span>
            ) : null}
            {tr(langDict, pill.key)}
          </span>
        );
      })}
    </div>
  );
}
