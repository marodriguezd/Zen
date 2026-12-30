import { Pause, Play, RotateCcw } from 'lucide-react';
import { tr } from './text';

export function BreathingSessionControls({
  isPaused,
  onTogglePause,
  onReset,
  onFinish,
  langDict,
  pauseTone = 'deep',
}: {
  isPaused: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  onFinish?: () => void;
  langDict: Record<string, string>;
  // The preview's unified session-control grammar paints the pause
  // button with the current phase's own pair: the deep Verdigrís pair
  // in breathing and recovery, the cyan tonal pair in retention.
  pauseTone?: 'deep' | 'apnea';
}) {
  const pauseLabel = tr(langDict, isPaused ? 'resumeLabel' : 'pauseLabel');
  const pauseClasses =
    pauseTone === 'apnea'
      ? 'bg-[var(--zen-phase-apnea-bg)] text-[var(--zen-phase-apnea-fg)] hover:bg-[var(--zen-phase-apnea-bg)]'
      : 'bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]';
  return (
    // Session control row (Neon parity, P6 — the preview's unified
    // grammar): [reset | pause protagonist | Finalizar], one row of
    // contained squircles. Finalizar (finishEarly: records the partial
    // session and goes to Results) wears the coral tonal container of
    // the error palette — a contained destructive, not the plain text
    // link it was in the immersive chrome.
    <div className="flex w-full max-w-[26rem] items-center justify-center gap-3">
      <button
        type="button"
        title={tr(langDict, 'resetSessionLabel')}
        aria-label={tr(langDict, 'resetSessionLabel')}
        onClick={onReset}
        className="flex size-12 shrink-0 items-center justify-center rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
      >
        <RotateCcw size={22} />
      </button>
      {/* 1.2.2 design line: pause/resume is the big solid protagonist
          (icon + label); reset stays as the discreet outline button.
          Both were full pills until the capsule revocation
          (21 Dec 2026): now squircles at 1/3-of-height radius. */}
      <button
        type="button"
        title={pauseLabel}
        aria-label={pauseLabel}
        onClick={onTogglePause}
        className={`inline-flex h-12 flex-1 items-center justify-center gap-2.5 rounded-[1.1rem] corner-squircle px-6 text-base font-semibold transition-all active:scale-95 ${pauseClasses}`}
      >
        {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
        {pauseLabel}
      </button>
      {onFinish && (
        <button
          type="button"
          onClick={onFinish}
          className="inline-flex h-12 shrink-0 items-center rounded-[1rem] corner-squircle border border-error-container-foreground/35 bg-error-container px-5 text-base font-semibold text-error-container-foreground transition-all hover:brightness-125 active:scale-95"
        >
          {tr(langDict, 'finishBtn')}
        </button>
      )}
    </div>
  );
}
