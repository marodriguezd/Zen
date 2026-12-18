import { tr } from './text';

// Phase pills (1.2.2 design line): the hexagon's built-in text indicator
// restyled as pills. The active phase keeps today's treatment — its phase
// color at full weight with a filled dot; the others stay muted with a
// hollow dot. Colors are the same tokens the indicator uses today.
// Shared by the exercise, retention and recovery screens so the three
// phases of a session always wear the same indicator.
const PHASE_PILLS = [
  { key: 'phaseBreathing', color: 'var(--zen-warm-amber)' },
  { key: 'phaseRetention', color: 'var(--zen-primary-cyan)' },
  { key: 'phaseRecovery', color: 'var(--zen-success-green)' },
] as const;

export type BreathingPhaseKey = (typeof PHASE_PILLS)[number]['key'];

export function BreathingPhasePills({
  active,
  langDict,
}: {
  active: BreathingPhaseKey;
  langDict: Record<string, string>;
}) {
  return (
    <div className="flex items-center justify-center gap-2">
      {PHASE_PILLS.map((pill) => {
        const isActive = pill.key === active;
        return (
          <span
            key={pill.key}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] uppercase tracking-[0.09em]"
            style={
              isActive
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
              style={isActive ? { backgroundColor: pill.color } : { border: '1.5px solid var(--zen-text-tertiary)' }}
            />
            {tr(langDict, pill.key)}
          </span>
        );
      })}
    </div>
  );
}
