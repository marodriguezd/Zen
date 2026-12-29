import { Flame, Pause, Play, RefreshCw, RotateCcw, SkipForward, Snowflake, Waves, X } from 'lucide-react';
import { useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { formatTimeDigital, tr } from './text';
import type { HydroSession } from './useHydroSession';

const PACING_KEY = 'zen_cold_pacing';

// Temperature color code (Miguel, 17 Dec 2026): the ring arc and glow — and
// the phase label/icon tint — go red in the hot phase and blue in the cold
// phase; controls stay Verdigrís. Hues sampled from the approved 1.2.2
// prototypes (hot variant 1d74b62e, cold variant bf52f4c6): the arc core
// measured #F75849 (hue 5°) and #72B7F9 (hue 209°). Neon pass (29 Dec
// 2026): the hues are kept exactly; the values move to the M3E tonal
// steps of the approved preview (the --zen-phase-hot-1 /
// --zen-phase-cold-1 tokens).
const HOT_COLOR = '#EB6B5E';
const COLD_COLOR = '#6CAEF2';

const RING_RADIUS = 84;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function HydroShowerScreen({
  session,
  langDict,
  onExitRequest,
}: {
  session: HydroSession;
  langDict: Record<string, string>;
  onExitRequest: () => void;
}) {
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
  const phaseColor = isHot ? HOT_COLOR : COLD_COLOR;
  const targetDuration = isHot ? config.hotDuration : config.coldDuration;
  // Progress counting up from 0 to 100% as time elapses
  const elapsedSec = Math.max(0, targetDuration - timeLeft);
  const progressPercent = targetDuration > 0 ? (elapsedSec / targetDuration) * 100 : 0;

  // 4s inhale / 6s exhale cold shock pacing
  const cycleSec = elapsedSec % 10;
  const isPacingInhale = cycleSec < 4;

  // The pacing rhythm now breathes through the ring's scale (it drove the
  // hexagon's scale before the 1.2.2 ring redesign); timings unchanged.
  let ringScale = isPlaying ? 1.05 : 1.0;
  let durationMs = 300;
  let easing = 'cubic-bezier(0.4, 0, 0.2, 1)';

  if (!isHot && isPacingActive && isPlaying) {
    if (isPacingInhale) {
      ringScale = 1.25;
      durationMs = 4000;
      easing = 'ease-out';
    } else {
      ringScale = 0.95;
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

  const PhaseIcon = isHot ? Flame : Snowflake;

  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2" style={{ color: phaseColor }}>
          <PhaseIcon size={20} />
          <span className="text-sm font-bold tracking-[0.25em] uppercase">
            {tr(langDict, isHot ? 'hotPhase' : 'coldPhase')}
          </span>
        </div>
        <button
          type="button"
          onClick={onExitRequest}
          aria-label={tr(langDict, 'confirmExitBtn')}
          title={tr(langDict, 'confirmExitBtn')}
          className="flex h-11 w-11 items-center justify-center rounded-[0.9rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center">
        <div className="relative" style={{ width: 'min(80vw, 320px)', height: 'min(80vw, 320px)' }}>
          <div
            className="absolute inset-0 transition-transform"
            style={{
              transform: `scale(${ringScale})`,
              transitionDuration: `${durationMs}ms`,
              transitionTimingFunction: easing,
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full"
              style={{ background: `radial-gradient(circle, ${phaseColor}59 0%, transparent 65%)` }}
            />
            <button
              type="button"
              onClick={session.togglePlaying}
              aria-label={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
              title={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
              className="absolute inset-0 block h-full w-full cursor-pointer"
            >
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden="true">
                <circle
                  cx="100"
                  cy="100"
                  r={RING_RADIUS}
                  fill="none"
                  strokeWidth="11"
                  className="stroke-foreground/10"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={phaseColor}
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE * (1 - progressPercent / 100)}
                  style={{ filter: `drop-shadow(0 0 5px ${phaseColor})` }}
                />
              </svg>
            </button>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-8 text-center">
              <PhaseIcon size={40} style={{ color: phaseColor }} />
              <div className="font-heading text-7xl font-bold tabular-nums text-foreground" aria-live="polite">
                {formatTimeDigital(timeLeft)}
              </div>
              <div className="text-2xl font-bold" style={{ color: phaseColor }} aria-live="polite">
                {instructionText}
              </div>
              <div className="text-[11px] font-semibold tracking-[0.35em] text-foreground/60 uppercase">
                {tr(langDict, isHot ? 'hydroHotWaterLabel' : 'hydroColdWaterLabel')}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="flex items-center gap-2 rounded-full border border-foreground/10 glass px-4 py-2 text-sm font-semibold text-foreground">
            <RefreshCw size={15} className="text-primary" />
            {tr(langDict, 'hydroRoundInfo', { current: currentRound, total: config.rounds })}
          </span>
          <button
            type="button"
            onClick={togglePacing}
            title={tr(langDict, 'pacingActiveDesc')}
            className={`flex items-center gap-2 rounded-[0.8rem] corner-squircle border px-4 py-2 text-sm font-semibold backdrop-blur-xl transition-all ${
              isPacingActive
                ? 'border-secondary bg-secondary/20 text-secondary'
                : 'border-foreground/10 bg-card/70 text-muted-foreground'
            }`}
          >
            <Waves size={15} />
            <span>
              {tr(langDict, 'pacingToggleLabel')}: {isPacingActive ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
            title={tr(langDict, 'resetSessionLabel')}
            onClick={session.stopSession}
            aria-label={tr(langDict, 'resetSessionLabel')}
          >
            <RotateCcw size={22} />
          </button>
          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-[1rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
            title={tr(langDict, 'hydroSkipPhaseLabel')}
            onClick={session.skipPhase}
            aria-label={tr(langDict, 'hydroSkipPhaseLabel')}
          >
            <SkipForward size={22} />
          </button>
        </div>

        <button
          type="button"
          className="flex w-full max-w-sm items-center justify-center gap-2 rounded-[1.25rem] corner-squircle bg-primary-container py-4 text-lg font-bold text-primary-container-foreground transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-95"
          onClick={session.togglePlaying}
          title={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
          aria-label={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
        >
          {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
          {isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
        </button>

        <button
          type="button"
          className="w-full max-w-sm rounded-[1.1rem] corner-squircle border border-foreground/20 py-3.5 text-base font-semibold text-foreground transition-all hover:bg-foreground/5 active:scale-95"
          onClick={session.finishEarly}
        >
          {tr(langDict, 'hydroFinishBtn')}
        </button>
      </div>
    </div>
  );
}
