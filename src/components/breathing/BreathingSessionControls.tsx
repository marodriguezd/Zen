import { Pause, Play, RotateCcw } from 'lucide-react';
import { tr } from './text';

export function BreathingSessionControls({
  isPaused,
  onTogglePause,
  onReset,
  langDict,
}: {
  isPaused: boolean;
  onTogglePause: () => void;
  onReset: () => void;
  langDict: Record<string, string>;
}) {
  const pauseLabel = tr(langDict, isPaused ? 'resumeLabel' : 'pauseLabel');
  return (
    <>
      <button
        type="button"
        title={tr(langDict, 'resetSessionLabel')}
        aria-label={tr(langDict, 'resetSessionLabel')}
        onClick={onReset}
        className="rounded-full border border-foreground/15 bg-foreground/5 p-3 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
      >
        <RotateCcw size={22} />
      </button>
      <button
        type="button"
        title={pauseLabel}
        aria-label={pauseLabel}
        onClick={onTogglePause}
        className="rounded-full bg-primary p-4 text-primary-foreground transition-all hover:opacity-90 active:scale-95"
      >
        {isPaused ? <Play size={28} fill="currentColor" /> : <Pause size={28} fill="currentColor" />}
      </button>
    </>
  );
}
