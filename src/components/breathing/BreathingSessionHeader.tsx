import { X } from 'lucide-react';
import { useState } from 'react';
import type { ZenPauseSessionDetail } from '../../types/events';
import { ExitConfirmModal } from '../ExitConfirmModal';
import { tr } from './text';
import type { BreathingSession } from './useBreathingSession';

export function BreathingSessionHeader({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { phase } = session;
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  // Config phase (1.2.2 design line): minimal Mountain header — hexagon
  // logo + tab title, no progress track or session chrome.
  if (phase === 'idle') {
    return (
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="zen-hex-badge">
            <img src="/assets/zen-icon.svg" alt="Zen" />
          </div>
          <h1 className="font-heading text-[1.35rem] font-bold text-foreground">{tr(langDict, 'tabBreathing')}</h1>
        </div>
      </div>
    );
  }

  const inSession = phase === 'breathing' || phase === 'retention' || phase === 'recovery';

  // Session phases (1.2.2 design line): immersive chrome — a small green
  // letterspaced module label and, while a session is live, a round ✕ that
  // runs the shell's guarded exit flow: pause the session through the same
  // `zen-pause-session` bus the shell drives, show the shared
  // ExitConfirmModal, and on confirm dispatch the same exit event the shell
  // sends (the session hook discards the session via resetSession); on
  // cancel the session resumes. No title or progress band.
  const requestExit = () => {
    window.dispatchEvent(new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: true } }));
    setShowExitConfirm(true);
  };
  const confirmExit = () => {
    setShowExitConfirm(false);
    window.dispatchEvent(
      new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: false, exit: true } }),
    );
  };
  const cancelExit = () => {
    setShowExitConfirm(false);
    window.dispatchEvent(new CustomEvent<ZenPauseSessionDetail>('zen-pause-session', { detail: { pause: false } }));
  };

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
          {tr(langDict, 'tabBreathing')}
        </span>
        {inSession && (
          <button
            type="button"
            title={tr(langDict, 'confirmExitTitle')}
            aria-label={tr(langDict, 'confirmExitTitle')}
            onClick={requestExit}
            className="flex size-11 shrink-0 items-center justify-center rounded-[0.9rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
          >
            <X size={20} />
          </button>
        )}
      </div>
      {inSession && (
        <ExitConfirmModal isOpen={showExitConfirm} onConfirm={confirmExit} onCancel={cancelExit} langDict={langDict} />
      )}
    </div>
  );
}
