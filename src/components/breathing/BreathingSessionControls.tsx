import { Pause, Play, RotateCcw } from 'lucide-react';
import { tr } from './text';

export function BreathingSessionControls({
  isPaused,
  onTogglePause,
  onReset,
  onFinish,
  langDict,
}: {
  isPaused: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  onFinish?: () => void;
  langDict: Record<string, string>;
}) {
  const pauseLabel = tr(langDict, isPaused ? 'resumeLabel' : 'pauseLabel');
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          title={tr(langDict, 'resetSessionLabel')}
          aria-label={tr(langDict, 'resetSessionLabel')}
          onClick={onReset}
          className="flex size-12 shrink-0 items-center justify-center rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          <RotateCcw size={22} />
        </button>
        {/* 1.2.2 design line: pause/resume is the big solid light-green
            primary (icon + label); reset stays as the discreet outline
            button. Both were full pills until the capsule revocation
            (21 Dec 2026): now squircles at 1/3-of-height radius. */}
        <button
          type="button"
          title={pauseLabel}
          aria-label={pauseLabel}
          onClick={onTogglePause}
          className="inline-flex items-center gap-2.5 rounded-[1.1rem] corner-squircle bg-primary-container px-8 py-3.5 text-base font-semibold text-primary-container-foreground transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-95"
        >
          {isPaused ? <Play size={24} fill="currentColor" /> : <Pause size={24} fill="currentColor" />}
          {pauseLabel}
        </button>
      </div>
      {/* Finalizar (finishEarly: records the partial session and goes to
          Results) lived in the old header band; in the immersive chrome it
          sits discreetly under the pause pill so no session phase loses it. */}
      {onFinish && (
        <button
          type="button"
          onClick={onFinish}
          className="text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
        >
          {tr(langDict, 'finishBtn')}
        </button>
      )}
    </div>
  );
}
