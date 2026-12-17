import { Flame, Pause, Play, RotateCcw, SkipForward, Snowflake, Wind } from 'lucide-react';
import { useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { BreathingSphere } from '../BreathingSphere';
import { formatTimeDigital, tr } from './text';
import type { HydroSession } from './useHydroSession';

const PACING_KEY = 'zen_cold_pacing';

export function HydroShowerScreen({ session, langDict }: { session: HydroSession; langDict: Record<string, string> }) {
  const { config, phase, currentRound, timeLeft, isPlaying } = session;
  const [isPacingActive, setIsPacingActive] = useState(() => platformStorage.getItem(PACING_KEY) === 'true');

  if (phase !== 'hot' && phase !== 'cold') return null;

  const togglePacing = () => {
    setIsPacingActive((prev) => {
      const next = !prev;
      platformStorage.setItem(PACING_KEY, String(next));
      return next;
    });
  };

  const isHot = phase === 'hot';
  const targetDuration = isHot ? config.hotDuration : config.coldDuration;
  // Progress counting up from 0 to 100% as time elapses
  const elapsedSec = Math.max(0, targetDuration - timeLeft);
  const progressPercent = targetDuration > 0 ? (elapsedSec / targetDuration) * 100 : 0;

  // 4s inhale / 6s exhale cold shock pacing
  const cycleSec = elapsedSec % 10;
  const isPacingInhale = cycleSec < 4;

  let sphereScale = isPlaying ? 1.05 : 1.0;
  let durationMs = 300;
  let easing = 'cubic-bezier(0.4, 0, 0.2, 1)';

  if (!isHot && isPacingActive && isPlaying) {
    if (isPacingInhale) {
      sphereScale = 1.25;
      durationMs = 4000;
      easing = 'ease-out';
    } else {
      sphereScale = 0.95;
      durationMs = 6000;
      easing = 'ease-in-out';
    }
  }

  const instructionText = isHot
    ? tr(langDict, 'hydroHotPhase')
    : isPacingActive && isPlaying
      ? isPacingInhale
        ? tr(langDict, 'pacingInhale')
        : tr(langDict, 'pacingExhale')
      : tr(langDict, 'hydroColdPhase');

  return (
    <div className="flex h-full flex-col items-center justify-evenly px-4 py-4">
      <div className="text-sm font-medium text-muted-foreground">
        {tr(langDict, 'hydroRoundInfo', { current: currentRound, total: config.rounds })}
      </div>

      <div
        className={`min-h-8 text-center text-xl font-bold ${isHot ? 'text-tertiary' : 'text-secondary'}`}
        aria-live="polite"
      >
        {instructionText}
      </div>

      {!isHot && (
        <button
          type="button"
          onClick={togglePacing}
          title={tr(langDict, 'pacingActiveDesc')}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
            isPacingActive
              ? 'border-secondary bg-secondary/20 text-secondary'
              : 'border-foreground/15 bg-foreground/5 text-muted-foreground'
          }`}
        >
          <Wind size={13} />
          <span>
            {tr(langDict, 'pacingToggleLabel')}: {isPacingActive ? 'ON' : 'OFF'}
          </span>
        </button>
      )}

      <BreathingSphere
        phase={phase}
        scale={sphereScale}
        durationMs={durationMs}
        easing={easing}
        isPulsing={isPlaying && !isPacingActive}
        progress={progressPercent}
        icon={isHot ? <Flame size={54} color="white" /> : <Snowflake size={54} color="white" />}
        onClick={session.togglePlaying}
      />

      <div className="my-1 text-5xl font-bold tabular-nums text-foreground" aria-live="polite">
        {formatTimeDigital(timeLeft)}
      </div>

      {isHot && (
        <div className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
          <span>{tr(langDict, 'hydroNextPhaseLabel')}</span>
          <span className="font-semibold text-secondary">
            {tr(langDict, 'hydroColdPhase')} ({formatTimeDigital(config.coldDuration)})
          </span>
        </div>
      )}

      <div className="mt-2 flex items-center justify-center gap-4">
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
          title={tr(langDict, 'resetSessionLabel')}
          onClick={session.stopSession}
          aria-label={tr(langDict, 'resetSessionLabel')}
        >
          <RotateCcw size={22} />
        </button>
        <button
          type="button"
          className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95"
          onClick={session.togglePlaying}
          title={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
          aria-label={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
        >
          {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
        </button>
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
          title={tr(langDict, 'hydroSkipPhaseLabel')}
          onClick={session.skipPhase}
          aria-label={tr(langDict, 'hydroSkipPhaseLabel')}
        >
          <SkipForward size={22} />
        </button>
      </div>

      <button
        type="button"
        className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition-all hover:text-foreground"
        onClick={session.skipPhase}
      >
        {isHot
          ? tr(langDict, 'hydroSkipToColdBtn')
          : currentRound === config.rounds
            ? tr(langDict, 'hydroFinishBtn')
            : tr(langDict, 'hydroSkipToHotBtn')}
      </button>
    </div>
  );
}
