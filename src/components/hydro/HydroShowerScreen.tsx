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

  // Inside the ring the approved preview carries only the clock and, when
  // the app has one, the breathing guide. With the tinted header bar now
  // naming the phase, the old phase-name line and the water label inside
  // the ring merely repeated it («Ducha Fría / AGUA FRÍA»). The app's real
  // guide is the 4s/6s pacing text, shown while pacing is active; the
  // preview's always-on hints are not app copy in any language, so nothing
  // is invented for the pacing-off state.
  const pacingGuide =
    !isHot && isPacingActive && isPlaying
      ? isPacingInhale
        ? tr(langDict, 'pacingInhale')
        : tr(langDict, 'pacingExhale')
      : null;

  const PhaseIcon = isHot ? Flame : Snowflake;

  return (
    <div className="flex h-full flex-col px-4 pt-4 pb-6">
      {/* Tinted phase header bar (approved preview, screen 09): the phase
          container token with its line color as border, the phase name in
          Syne, and the exit button seated inside the bar. The preview's
          subtitle («Fase térmica de preparación» / «Exposición activa ·
          Respira profundo») is not app copy in any language, so it is not
          invented here — see the P8 delivery note. */}
      <div
        className="flex items-center justify-between rounded-[0.95rem] corner-squircle border px-3 py-2.5"
        style={{
          backgroundColor: `var(--zen-phase-${isHot ? 'hot' : 'cold'}-bg)`,
          borderColor: `color-mix(in srgb, var(--zen-phase-${isHot ? 'hot' : 'cold'}-line) 41%, transparent)`,
        }}
      >
        <div className="flex items-center gap-2" style={{ color: `var(--zen-phase-${isHot ? 'hot' : 'cold'}-fg)` }}>
          <PhaseIcon size={18} />
          <span className="font-heading text-[15px] font-bold">{tr(langDict, isHot ? 'hotPhase' : 'coldPhase')}</span>
        </div>
        <button
          type="button"
          onClick={onExitRequest}
          aria-label={tr(langDict, 'confirmExitBtn')}
          title={tr(langDict, 'confirmExitBtn')}
          className="flex h-[30px] w-[30px] items-center justify-center rounded-[0.65rem] corner-squircle transition-all hover:brightness-125 active:scale-95"
          style={{ backgroundColor: 'rgb(17 19 26 / 0.55)', color: '#EDF2E9' }}
        >
          <X size={14} />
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
              {pacingGuide && (
                <div className="text-2xl font-bold" style={{ color: phaseColor }} aria-live="polite">
                  {pacingGuide}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        {/* Round + pacing chips share one geometry (approved preview,
            screen 09): squircle, monolith surface, the same height — the
            round chip was a full capsule next to a squircle toggle. The
            pacing ON state takes the deep Verdigrís pair. */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="flex h-10 items-center gap-2 rounded-[0.8rem] corner-squircle border border-foreground/10 bg-card px-4 text-sm font-semibold text-foreground">
            <RefreshCw size={15} className="text-primary" />
            {tr(langDict, 'hydroRoundInfo', { current: currentRound, total: config.rounds })}
          </span>
          <button
            type="button"
            onClick={togglePacing}
            title={tr(langDict, 'pacingActiveDesc')}
            className={`flex h-10 items-center gap-2 rounded-[0.8rem] corner-squircle border px-4 text-sm font-semibold transition-all ${
              isPacingActive
                ? 'border-primary/40 bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)]'
                : 'border-foreground/10 bg-card text-muted-foreground'
            }`}
          >
            <Waves size={15} />
            <span>
              {tr(langDict, 'pacingToggleLabel')}: {isPacingActive ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {/* Unified session deck (approved preview, screen 09): one row —
            secondary, protagonist pause, secondary — with Finalizar
            full-width below in the coral tonal pair. The left secondary
            keeps the app's real «Reiniciar sesión» action (stopSession)
            and its restart glyph: the preview's ■ is a stop the app does
            not have as an action separate from Finalizar. Skip carries
            the cold tint, as drawn. Handlers are untouched. */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            className="flex h-[54px] w-[54px] items-center justify-center rounded-[0.95rem] corner-squircle border border-foreground/10 bg-card text-foreground transition-all hover:bg-foreground/10 active:scale-95"
            title={tr(langDict, 'resetSessionLabel')}
            onClick={session.stopSession}
            aria-label={tr(langDict, 'resetSessionLabel')}
          >
            <RotateCcw size={22} />
          </button>
          <button
            type="button"
            className="flex h-[54px] w-[68px] items-center justify-center rounded-[1.125rem] corner-squircle bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-95"
            onClick={session.togglePlaying}
            title={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
            aria-label={isPlaying ? tr(langDict, 'pauseLabel') : tr(langDict, 'resumeLabel')}
          >
            {isPlaying ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="flex h-[54px] w-[54px] items-center justify-center rounded-[0.95rem] corner-squircle border transition-all hover:brightness-125 active:scale-95"
            style={{
              backgroundColor: 'var(--zen-phase-cold-bg)',
              borderColor: 'color-mix(in srgb, var(--zen-phase-cold-line) 38%, transparent)',
              color: 'var(--zen-phase-cold-line)',
            }}
            title={tr(langDict, 'hydroSkipPhaseLabel')}
            onClick={session.skipPhase}
            aria-label={tr(langDict, 'hydroSkipPhaseLabel')}
          >
            <SkipForward size={22} />
          </button>
        </div>

        <button
          type="button"
          className="w-full max-w-sm rounded-[0.9rem] corner-squircle border py-3.5 text-base font-semibold transition-all hover:brightness-110 active:scale-95"
          style={{
            backgroundColor: 'var(--zen-error-bg)',
            color: 'var(--zen-error-fg)',
            borderColor: 'color-mix(in srgb, var(--zen-error) 34%, transparent)',
          }}
          onClick={session.finishEarly}
        >
          {tr(langDict, 'hydroFinishBtn')}
        </button>
      </div>
    </div>
  );
}
