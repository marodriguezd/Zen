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

  // Session phases (Neon parity, P6 — the approved preview's immersive
  // chrome): no module label and no title band; on the left, the round
  // badge as a tonal squircle in the CURRENT PHASE's palette (the
  // preview's `Ronda 1 / 3` chip), and on the right the ✕ that runs the
  // shell's guarded exit flow: pause the session through the same
  // `zen-pause-session` bus the shell drives, show the shared
  // ExitConfirmModal, and on confirm dispatch the same exit event the
  // shell sends (the session hook discards the session via
  // resetSession); on cancel the session resumes.
  const badgeTones =
    phase === 'retention'
      ? {
          backgroundColor: 'var(--zen-phase-apnea-bg)',
          color: 'var(--zen-phase-apnea-fg)',
          borderColor: 'color-mix(in srgb, var(--zen-phase-apnea-line) 34%, transparent)',
        }
      : phase === 'recovery'
        ? {
            backgroundColor: 'var(--zen-phase-rec-bg)',
            color: 'var(--zen-phase-rec-fg)',
            borderColor: 'color-mix(in srgb, var(--zen-phase-rec-line) 36%, transparent)',
          }
        : {
            backgroundColor: 'var(--zen-phase-breath-bg)',
            color: 'var(--zen-phase-breath-fg)',
            borderColor: 'color-mix(in srgb, var(--zen-phase-breath-line) 34%, transparent)',
          };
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
        {inSession ? (
          <span
            className="inline-flex items-center rounded-[0.65rem] corner-squircle border px-2.5 py-1.5 text-xs font-bold"
            style={badgeTones}
          >
            {tr(langDict, 'roundInfo', {
              current: session.currentRound,
              total: session.config.rounds === 11 ? '∞' : session.config.rounds,
            })}
          </span>
        ) : (
          // Results/stats keep the module label they always had; only
          // the live session phases wear the preview's badge chrome.
          <span className="text-sm font-semibold uppercase tracking-[0.25em] text-primary">
            {tr(langDict, 'tabBreathing')}
          </span>
        )}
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
