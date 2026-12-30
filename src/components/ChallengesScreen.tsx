import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Mountain,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Square,
  Wind,
  X,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { platformStorage } from '../platform/storage';
import { disableKeepAwake, enableKeepAwake, triggerHaptic } from '../services/nativeService';
import {
  playCompletionFanfare,
  playCountdownBeep,
  playPrepCountdownCue,
  playTransitionCue,
  playWaterMilestoneCue,
} from '../services/zenAudioService';
import {
  type ChallengeDay,
  loadWimHofStore,
  recordColdSession,
  resetChallenge,
  updateChallengeDay,
} from '../services/zenStore';
import type { ZenPauseSessionDetail, ZenSessionActiveDetail, ZenSessionStateDetail } from '../types/events';
import { BreathingSphere } from './BreathingSphere';
import { ExitConfirmModal } from './ExitConfirmModal';
import { HexagonEmblem } from './HexagonEmblem';
import { formatTimeDigital } from './hydro/text';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Progress } from './ui/progress';

interface ChallengesScreenProps {
  langDict: Record<string, string>;
}

export const ChallengesScreen: React.FC<ChallengesScreenProps> = ({ langDict }) => {
  const [storeData, setStoreData] = useState(() => loadWimHofStore());
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const store = loadWimHofStore();
    const firstPending = store.challengeDays.find((d) => !d.completed);
    return firstPending ? firstPending.day : 20;
  });

  // Health & safety gate (Block 4, audit finding 13): the first time a
  // cold-shower day is started, the localized safety warning must be
  // acknowledged first. The acknowledgement persists under
  // `zen_safety_ack_cold`; the pending day starts right after confirming.
  const [pendingSafetyDay, setPendingSafetyDay] = useState<ChallengeDay | null>(null);

  // Active challenge session runner
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [sessionStage, setSessionStage] = useState<'prep' | 'cold'>('cold');
  const [prepCountdown, setPrepCountdown] = useState(5);
  const [timeLeft, setTimeLeft] = useState(15);
  const [isPacingActive, setIsPacingActive] = useState<boolean>(() => {
    return platformStorage.getItem('zen_cold_pacing') === 'true';
  });
  // Guarded exit (the session ✕ grammar of the house): the live view's
  // ✕ and stop control pause the runner and ask through the shared
  // ExitConfirmModal before discarding the session.
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const exitWasPlayingRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  // Monotonic timer state (Block 2, audit findings 19 & 24; AGENTS.md §2.4):
  // elapsed time is accumulated in *milliseconds* from performance.now()
  // deltas — never Date.now() — and rounded only when displayed. Pausing
  // folds the running segment into the accumulator of the *current* stage,
  // so prep time accumulates across pauses (resume continues the countdown
  // instead of restarting the 5 s) and the cold phase keeps its sub-second
  // remainder instead of losing it to a Math.floor at pause time.
  const stageRef = useRef<'prep' | 'cold'>('cold');
  const segmentStartRef = useRef<number | null>(null);
  const prepAccumMsRef = useRef(0);
  const coldAccumMsRef = useRef(0);
  const lastMilestoneSecRef = useRef<number | null>(null);
  const lastPrepSecRef = useRef<number | null>(null);
  const lastCountdownSecRef = useRef<number | null>(null);

  const foldSegment = () => {
    if (segmentStartRef.current !== null) {
      const delta = performance.now() - segmentStartRef.current;
      if (stageRef.current === 'prep') {
        prepAccumMsRef.current += delta;
      } else {
        coldAccumMsRef.current += delta;
      }
      segmentStartRef.current = null;
    }
  };

  const startSegment = () => {
    segmentStartRef.current = performance.now();
  };

  const elapsedMsFor = (stage: 'prep' | 'cold'): number => {
    const accum = stage === 'prep' ? prepAccumMsRef.current : coldAccumMsRef.current;
    if (segmentStartRef.current !== null && stageRef.current === stage) {
      return accum + (performance.now() - segmentStartRef.current);
    }
    return accum;
  };

  const togglePacing = () => {
    setIsPacingActive((prev) => {
      const next = !prev;
      platformStorage.setItem('zen_cold_pacing', String(next));
      return next;
    });
  };

  const refreshData = () => {
    const updated = loadWimHofStore();
    setStoreData(updated);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: suscripción única al montar; refreshData lee el store, no valores de render
  useEffect(() => {
    window.addEventListener('zen-store-update', refreshData);
    window.addEventListener('zen-sync', refreshData);
    return () => {
      window.removeEventListener('zen-store-update', refreshData);
      window.removeEventListener('zen-sync', refreshData);
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: escucha global registrada una sola vez; trabaja con refs y setters estables
  useEffect(() => {
    const handlePause = (e: CustomEvent<ZenPauseSessionDetail>) => {
      if (e.detail?.exit) {
        if (timerRef.current) cancelAnimationFrame(timerRef.current);
        segmentStartRef.current = null;
        setIsSessionActive(false);
        setIsPlaying(false);
        disableKeepAwake();
      } else if (e.detail?.pause) {
        foldSegment();
        setIsPlaying(false);
      }
    };
    window.addEventListener('zen-pause-session', handlePause);
    return () => {
      window.removeEventListener('zen-pause-session', handlePause);
    };
  }, []);

  // Emit active session state to prevent accidental tab navigation.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent<ZenSessionStateDetail>('zen-session-state', {
        detail: { app: 'challenge', active: isSessionActive },
      }),
    );
  }, [isSessionActive]);

  // Immersive shell signal (the 1.2.2 mechanism, as in BreathingApp and
  // HydroApp): while the live session runs, the shell hides the nav
  // capsule and the rail. This screen never raised it, so the dock
  // stayed over the session (Neon re-audit 2, N1). The unmount cleanup
  // guarantees the nav cannot stick hidden.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent<ZenSessionActiveDetail>('zen-session-active', { detail: { active: isSessionActive } }),
    );
  }, [isSessionActive]);

  useEffect(() => {
    return () => {
      window.dispatchEvent(
        new CustomEvent<ZenSessionActiveDetail>('zen-session-active', { detail: { active: false } }),
      );
    };
  }, []);

  const currentDayItem = storeData.challengeDays.find((d) => d.day === selectedDay) || storeData.challengeDays[0];
  const completedCount = storeData.challengeDays.filter((d) => d.completed).length;
  const progressPercent = Math.round((completedCount / 20) * 100);

  // Week header color code from the approved Neon preview (screen 12):
  // week 1 mint, week 2 glacier, weeks 3–4 neutral subtext. Semantic
  // tokens only — each resolves per theme in src/styles/tokens.css.
  const weeks = [
    {
      number: 1,
      title: langDict.week1Title || 'Semana 1: Adaptación (15s)',
      days: storeData.challengeDays.slice(0, 5),
      toneClass: 'text-[var(--zen-mint)]',
    },
    {
      number: 2,
      title: langDict.week2Title || 'Semana 2: Resiliencia (30s)',
      days: storeData.challengeDays.slice(5, 10),
      toneClass: 'text-[var(--zen-phase-cold-line)]',
    },
    {
      number: 3,
      title: langDict.week3Title || 'Semana 3: Fortaleza (45s)',
      days: storeData.challengeDays.slice(10, 15),
      toneClass: 'text-muted-foreground',
    },
    {
      number: 4,
      title: langDict.week4Title || 'Semana 4: Maestría (60s)',
      days: storeData.challengeDays.slice(15, 20),
      toneClass: 'text-muted-foreground',
    },
  ];

  const requestStartDaySession = (day: ChallengeDay) => {
    if (platformStorage.getItem('zen_safety_ack_cold') === 'true') {
      startDaySession(day);
    } else {
      setSelectedDay(day.day);
      setPendingSafetyDay(day);
    }
  };

  const acknowledgeSafetyAndStart = () => {
    platformStorage.setItem('zen_safety_ack_cold', 'true');
    const day = pendingSafetyDay;
    setPendingSafetyDay(null);
    if (day) startDaySession(day);
  };

  const startDaySession = (day: ChallengeDay) => {
    setSelectedDay(day.day);
    setTimeLeft(day.targetSec);
    prepAccumMsRef.current = 0;
    coldAccumMsRef.current = 0;
    lastMilestoneSecRef.current = null;
    lastPrepSecRef.current = 5;
    lastCountdownSecRef.current = null;
    stageRef.current = 'prep';
    setSessionStage('prep');
    setPrepCountdown(5);
    segmentStartRef.current = performance.now();
    setIsSessionActive(true);
    setIsPlaying(true);
    enableKeepAwake();
    playPrepCountdownCue(0.85, 5);
    triggerHaptic('medium');
  };

  const skipPrep = () => {
    stageRef.current = 'cold';
    setSessionStage('cold');
    coldAccumMsRef.current = 0;
    segmentStartRef.current = isPlaying ? performance.now() : null;
    playTransitionCue('cold', 0.85);
    triggerHaptic('medium');
  };

  const stopDaySession = () => {
    if (timerRef.current) cancelAnimationFrame(timerRef.current);
    segmentStartRef.current = null;
    setIsSessionActive(false);
    setIsPlaying(false);
    stageRef.current = 'cold';
    setSessionStage('cold');
    disableKeepAwake();
  };

  // Guarded exit flow (mirrors BreathingSessionHeader): fold the running
  // segment and pause while the modal is up; confirming discards the
  // session through stopDaySession, cancelling resumes exactly where
  // the countdown stopped.
  const requestExit = () => {
    exitWasPlayingRef.current = isPlaying;
    if (isPlaying) {
      foldSegment();
      setIsPlaying(false);
    }
    setShowExitConfirm(true);
  };

  const confirmExit = () => {
    setShowExitConfirm(false);
    stopDaySession();
  };

  const cancelExit = () => {
    setShowExitConfirm(false);
    if (exitWasPlayingRef.current) {
      startSegment();
      setIsPlaying(true);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: el bucle se rearma solo con isSessionActive/isPlaying; el objetivo se captura al armar (la sesión es de un día fijo) y el resto vive en refs
  useEffect(() => {
    if (!isSessionActive || !isPlaying) {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
      return;
    }

    const targetDuration = currentDayItem.targetSec;

    const tick = () => {
      if (sessionStage === 'prep') {
        const remPrepMs = Math.max(0, 5000 - elapsedMsFor('prep'));
        const remPrep = Math.ceil(remPrepMs / 1000);
        setPrepCountdown(remPrep);

        if (remPrep !== lastPrepSecRef.current) {
          lastPrepSecRef.current = remPrep;
          playPrepCountdownCue(0.85, remPrep);
        }

        if (remPrepMs <= 0) {
          stageRef.current = 'cold';
          setSessionStage('cold');
          coldAccumMsRef.current = 0;
          segmentStartRef.current = performance.now();
          playTransitionCue('cold', 0.9);
          triggerHaptic('success');
          return;
        }

        timerRef.current = requestAnimationFrame(tick);
        return;
      }

      const elapsedSec = Math.floor(elapsedMsFor('cold') / 1000);
      const remaining = Math.max(0, targetDuration - elapsedSec);
      setTimeLeft(remaining);

      // Acoustic water milestone chimes every 60s (QA 1.1.2 decision,
      // 12 Dec 2026 — same cadence as Hydrocicle's TimerContext)
      if (elapsedSec > 0 && elapsedSec % 60 === 0 && elapsedSec !== lastMilestoneSecRef.current && remaining > 5) {
        lastMilestoneSecRef.current = elapsedSec;
        playWaterMilestoneCue(0.9, elapsedSec);
      }

      if (remaining > 0 && remaining <= 5 && remaining !== lastCountdownSecRef.current) {
        lastCountdownSecRef.current = remaining;
        playCountdownBeep(0.7, remaining);
      }

      if (remaining <= 0) {
        playCompletionFanfare(0.9);
        triggerHaptic('success');
        updateChallengeDay(currentDayItem.day, true, targetDuration);
        recordColdSession({
          id: `challenge-day-${currentDayItem.day}-${Date.now()}`,
          date: Date.now(),
          type: 'challenge',
          totalColdTime: targetDuration,
          challengeDay: currentDayItem.day,
          notes: `Reto 20 Días - Día ${currentDayItem.day}`,
        });
        stopDaySession();
        refreshData();
        return;
      }

      timerRef.current = requestAnimationFrame(tick);
    };

    timerRef.current = requestAnimationFrame(tick);

    return () => {
      if (timerRef.current) cancelAnimationFrame(timerRef.current);
    };
  }, [isSessionActive, isPlaying, sessionStage, currentDayItem]);

  const handleTogglePlayPause = () => {
    if (isPlaying) {
      // Fold the running segment into the current stage's accumulator with
      // millisecond precision: prep resumes where it stopped, and cold
      // keeps its sub-second remainder.
      foldSegment();
      setIsPlaying(false);
    } else {
      startSegment();
      setIsPlaying(true);
    }
  };

  if (isSessionActive) {
    const targetSec = currentDayItem.targetSec;
    const elapsed = targetSec - timeLeft;
    const ringPercent = targetSec > 0 ? (elapsed / targetSec) * 100 : 0;

    // 4s inhale / 6s exhale cold shock pacing
    const cycleSec = elapsed % 10;
    const isPacingInhale = cycleSec < 4;

    let sphereScale = isPlaying ? 1.05 : 1.0;
    let durationMs = 300;
    let easing = 'cubic-bezier(0.4, 0, 0.2, 1)';

    if (sessionStage === 'cold' && isPacingActive && isPlaying) {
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

    const instructionTitle =
      sessionStage === 'prep'
        ? langDict.prepPhaseTitle || 'Prepárate para entrar'
        : isPacingActive && isPlaying
          ? isPacingInhale
            ? langDict.pacingInhale || 'Inhala suavemente (4s)'
            : langDict.pacingExhale || 'Exhala despacio y relaja (6s)'
          : `${langDict.coldPhase || 'Agua Fría'} (${targetSec}s)`;

    // Live-session chrome (Neon re-audit 2, N1 — the approved preview's
    // screen 13, in the grammar of the breathing session's screen 05):
    // immersive shell (the zen-session-active signal above), a cold-tonal
    // day badge and a guarded ✕ on top, a phase kicker over the Syne
    // instruction, the giant hexagon carrying the clock inside, the
    // two-phase step indicator, and the unified deck — coral stop and
    // deep-pair pause protagonist. The preview's headline literals
    // («Mantén la calma», «Gira al agua fría») are not app copy in any
    // language, so the headline keeps the app's real instruction texts,
    // as the Hydro screen kept its own (P8 precedent); the kicker, the
    // step labels and the in-hexagon sub-labels are the preview's
    // structural literals and live in the dictionary like P6's did.
    const isPrep = sessionStage === 'prep';
    const kicker = isPrep
      ? (langDict.challengeKickerPrep || 'Preparación · {seconds} segundos').replace('{seconds}', '5')
      : (langDict.challengeKickerCold || 'Exposición fría · Objetivo {seconds}s').replace(
          '{seconds}',
          String(targetSec),
        );
    const subtitle = isPrep
      ? langDict.prepCountdownSubtitle || 'Deja el móvil en un lugar seco y seguro. El agua fría comienza pronto.'
      : langDict.horseStanceGuide || 'Respira hondo y calmado, relaja los hombros y abraza el frío.';
    const stepLabel = (key: 'challengeStepPrep' | 'challengeStepCold', seconds: number, fallback: string) =>
      (langDict[key] || fallback).replace('{seconds}', String(seconds));

    const stepChipBase =
      'flex items-center justify-center gap-1.5 rounded-[0.65rem] corner-squircle border px-2 py-1.5 text-[0.68rem] font-bold';
    const stepChip = (stage: 'prep' | 'cold') => {
      const label =
        stage === 'prep'
          ? stepLabel('challengeStepPrep', 5, 'Preparación · {seconds} s')
          : stepLabel('challengeStepCold', targetSec, 'Frío · {seconds} s');
      if (stage === sessionStage) {
        const phaseName = stage === 'prep' ? 'breath' : 'cold';
        return (
          <span
            className={stepChipBase}
            style={{
              backgroundColor: `var(--zen-phase-${phaseName}-bg)`,
              color: `var(--zen-phase-${phaseName}-fg)`,
              borderColor: `color-mix(in srgb, var(--zen-phase-${phaseName}-line) 46%, transparent)`,
            }}
          >
            <span className="size-1.5 shrink-0 rounded-full bg-current" />
            {label}
          </span>
        );
      }
      if (stage === 'prep') {
        // Preparation already done: neutral seat, Verdigrís check.
        return (
          <span className={`${stepChipBase} border-foreground/10 bg-card`} style={{ color: 'var(--zen-verdigris)' }}>
            <Check size={13} strokeWidth={3} />
            {label}
          </span>
        );
      }
      // Cold still pending while preparing: neutral seat, muted label.
      return <span className={`${stepChipBase} border-foreground/10 bg-card text-muted-foreground`}>{label}</span>;
    };

    return (
      <div className="relative mx-auto flex h-full min-h-0 w-full max-w-xl flex-col px-[calc(0.625rem_+_var(--safe-area-inset-left,_env(safe-area-inset-left,0px)))] pt-[calc(1rem_+_var(--safe-area-inset-top,_env(safe-area-inset-top,0px)))] pr-[calc(0.625rem_+_var(--safe-area-inset-right,_env(safe-area-inset-right,0px)))] pb-[calc(1.5rem_+_var(--safe-area-inset-bottom,_env(safe-area-inset-bottom,0px)))]">
        {/* Ambient phase glow (the preview's screen-13 phone backdrop):
            the phase line tone at the preview's 16 % wash — the line
            token is the one defined for both themes. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse 90% 48% at 50% 42%, color-mix(in srgb, var(--zen-phase-${isPrep ? 'breath' : 'cold'}-line) 16%, transparent) 0%, transparent 72%)`,
          }}
        />

        <div className="relative flex shrink-0 items-center justify-between gap-3">
          <span
            className="inline-flex items-center rounded-[0.65rem] corner-squircle border px-2.5 py-1.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--zen-phase-cold-bg)',
              color: 'var(--zen-phase-cold-fg)',
              borderColor: 'color-mix(in srgb, var(--zen-phase-cold-line) 38%, transparent)',
            }}
          >
            {(langDict.challengeDayName || 'Día {day}').replace('{day}', String(currentDayItem.day))} ·{' '}
            {langDict.challengeShortTitle || 'Reto 20 Días'}
          </span>
          <button
            type="button"
            title={langDict.confirmExitTitle || '¿Salir de la sesión activa?'}
            aria-label={langDict.confirmExitTitle || '¿Salir de la sesión activa?'}
            onClick={requestExit}
            className="flex size-11 shrink-0 items-center justify-center rounded-[0.9rem] corner-squircle border border-foreground/15 bg-foreground/5 text-foreground transition-all hover:bg-foreground/10 active:scale-95"
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative flex w-full flex-1 flex-col items-center justify-center gap-4">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <div
              className="text-[0.72rem] font-bold tracking-[0.22em] uppercase"
              style={{ color: isPrep ? 'var(--zen-phase-breath-line)' : 'var(--zen-phase-cold-line)' }}
            >
              {kicker}
            </div>
            <div
              aria-live="polite"
              className="flex min-h-10 items-center justify-center font-heading text-[1.55rem] leading-tight font-bold text-foreground"
            >
              {instructionTitle}
            </div>
            <div className="text-[0.85rem] text-muted-foreground">{subtitle}</div>
          </div>

          {/* The stage class opts into the giant session size (hub.css,
              extended to this view alongside the breathing one); the
              component's own phase indicator is suppressed because the
              step row below replaces it in this chrome. Prep wears the
              amber preparation palette, not the hot-shower red the audit
              caught (N1). */}
          <div className="session-hex-stage [&_.sphere-phase-indicator]:[display:none]!">
            <BreathingSphere
              phase={isPrep ? 'breathing' : 'cold'}
              scale={sphereScale}
              durationMs={durationMs}
              easing={easing}
              isPulsing={isPlaying && !isPacingActive}
              progress={isPrep ? Math.min(100, Math.max(0, ((5 - prepCountdown) / 5) * 100)) : ringPercent}
              counter={formatTimeDigital(isPrep ? prepCountdown : timeLeft)}
              sub={isPrep ? langDict.hexSubPrep || 'prep.' : langDict.hexSubRemaining || 'restantes'}
              onClick={handleTogglePlayPause}
              ariaLabel={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
            />
          </div>

          <div className="grid w-full grid-cols-2 gap-1.5">
            {stepChip('prep')}
            {stepChip('cold')}
          </div>
        </div>

        <div className="relative flex w-full shrink-0 flex-col items-center gap-4">
          {/* Context slot: «Entrar ya» while preparing (deep pair, the
              A3-corrected protagonist tone), the pacing toggle in the
              cold phase (cold tonal seat, as screen 13 draws it). The
              slot keeps one height in both phases. */}
          <div className="flex h-11 items-center justify-center">
            {isPrep ? (
              <button
                type="button"
                onClick={skipPrep}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[0.85rem] corner-squircle bg-[var(--zen-verdigris-deep)] px-6 text-[0.95rem] font-semibold text-[var(--zen-verdigris-on)] transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-95"
              >
                {langDict.skipPrepBtn || 'Entrar ya'}
                <ArrowRight size={18} />
              </button>
            ) : (
              <button
                type="button"
                onClick={togglePacing}
                className={`inline-flex h-10 items-center gap-2 rounded-[0.8rem] corner-squircle border px-4 text-sm font-semibold transition-all active:scale-95 ${
                  isPacingActive ? '' : 'border-foreground/10 bg-card text-muted-foreground'
                }`}
                style={
                  isPacingActive
                    ? {
                        backgroundColor: 'var(--zen-phase-cold-bg)',
                        color: 'var(--zen-phase-cold-line)',
                        borderColor: 'color-mix(in srgb, var(--zen-phase-cold-line) 34%, transparent)',
                      }
                    : undefined
                }
                title={langDict.pacingActiveDesc || 'Ritmo 4s/6s activo para calmar el reflejo de jadeo'}
              >
                <Wind size={15} />
                <span>
                  {langDict.pacingToggleLabel || 'Ritmo 4s/6s'}: {isPacingActive ? 'ON' : 'OFF'}
                </span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              className="flex h-[54px] w-[54px] items-center justify-center rounded-[0.95rem] corner-squircle border transition-all hover:brightness-125 active:scale-95"
              style={{
                backgroundColor: 'var(--zen-error-bg)',
                color: 'var(--zen-error-fg)',
                borderColor: 'color-mix(in srgb, var(--zen-error) 34%, transparent)',
              }}
              title={langDict.cancelActionLabel || 'Cancelar'}
              aria-label={langDict.cancelActionLabel || 'Cancelar'}
              onClick={requestExit}
            >
              <Square size={17} fill="currentColor" />
            </button>
            <button
              type="button"
              className="flex h-14 w-14 items-center justify-center rounded-[1.15rem] corner-squircle bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] transition-all hover:bg-[var(--zen-verdigris-hover)] active:scale-95"
              onClick={handleTogglePlayPause}
              title={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
              aria-label={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
            >
              {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
            </button>
          </div>
        </div>

        <ExitConfirmModal isOpen={showExitConfirm} onConfirm={confirmExit} onCancel={cancelExit} langDict={langDict} />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full min-h-0 w-full max-w-xl flex-col overflow-y-auto px-[calc(0.625rem_+_var(--safe-area-inset-left,_env(safe-area-inset-left,0px)))] pt-[calc(0.85rem_+_var(--safe-area-inset-top,_env(safe-area-inset-top,0px)))] pr-[calc(0.625rem_+_var(--safe-area-inset-right,_env(safe-area-inset-right,0px)))] pb-14 [scrollbar-width:none]">
      <header className="mb-4 flex w-full shrink-0 items-center gap-2.5">
        <div className="zen-hex-badge">
          <img src="/assets/zen-icon.svg" alt="Zen" />
        </div>
        <h2 className="truncate font-heading text-[1.35rem] font-bold">{langDict.tabChallenges || 'Desafíos'}</h2>
      </header>

      {pendingSafetyDay && (
        <Card
          role="alert"
          className="mb-5 w-full shrink-0 border-destructive/50 glass-elevated shadow-[0_4px_20px_rgba(231,76,60,0.18)]"
        >
          <CardContent className="flex flex-col pt-2">
            <div className="mb-2.5 flex items-center gap-2 text-destructive">
              <ShieldAlert size={20} className="shrink-0" />
              <h4 className="text-base font-semibold">{langDict.safetyWarningTitle || 'Aviso de salud y seguridad'}</h4>
            </div>
            <p className="mb-4 text-[0.85rem] leading-[1.55] text-foreground">
              {langDict.safetyWarningShort ||
                'Nunca practiques apnea ni hiperventilación dentro del agua, conduciendo o de pie: podrías perder el conocimiento. Consulta a un médico antes de practicar si tienes problemas cardiovasculares, epilepsia o estás en embarazo.'}
            </p>
            <div className="flex gap-2.5">
              <Button type="button" size="pill-bold" className="flex-1" onClick={acknowledgeSafetyAndStart}>
                {langDict.safetyAckBtn || 'Entendido'}
              </Button>
              <Button type="button" variant="outline" size="pill-semibold" onClick={() => setPendingSafetyDay(null)}>
                {langDict.cancelBtn || 'Continuar'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Challenge hero (Neon parity pass, P9): the second hero card
          wears the same seat #4 glass as the hub hero — glass-hero
          gradient wash and specular hairline — with the cold ambient
          halo bleeding behind it, as its preview frame draws. The
          week cards below stay on the flat glass-elevated recipe:
          glass has fixed seats, it is not spread around. */}
      <div className="relative mb-5 w-full shrink-0">
        <div
          aria-hidden="true"
          className="hero-halo-cold pointer-events-none absolute inset-x-5 inset-y-2 rounded-[18px]"
        />
        <Card className="relative w-full glass-hero shadow-[inset_0_1px_0_var(--zen-glass-hero-hairline)] [--card-spacing:--spacing(5)]">
          <CardContent>
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.16em] text-primary uppercase">
                <Mountain size={14} className="shrink-0" />
                {langDict.activeChallengeLabel || 'Desafío activo'}
              </span>
              <Badge className="h-6 shrink-0 rounded-[0.55rem] corner-squircle border border-primary/25 bg-primary-container px-2.5 text-primary-container-foreground hover:bg-primary-container">
                {completedCount}/20 ({progressPercent}%)
              </Badge>
            </div>

            <div className="mb-4 flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3.5">
                <HexagonEmblem
                  phase="cold"
                  size={52}
                  value={`${currentDayItem.targetSec}s`}
                  progress={progressPercent}
                />
                <div className="min-w-0">
                  <h3 className="truncate font-heading text-[1.45rem] leading-tight font-bold">
                    {langDict.coldPhase || 'Ducha Fría'}
                  </h3>
                  <p className="mt-0.5 truncate text-[0.85rem] text-foreground/85">
                    {langDict.challengeTitle || 'Reto de 20 Días de Ducha Fría'}
                  </p>
                  <p className="text-[0.82rem] text-muted-foreground">
                    {langDict.challengeSubtitle || '4 semanas de adaptación progresiva al agua fría'}
                  </p>
                </div>
              </div>
              <Badge
                className={`mt-1 shrink-0 gap-1 rounded-[0.55rem] corner-squircle font-semibold ${
                  currentDayItem.completed
                    ? 'border border-primary/40 bg-primary/10 text-primary hover:bg-primary/10'
                    : 'border border-tertiary/50 bg-tertiary/10 text-tertiary hover:bg-tertiary/10'
                }`}
              >
                {currentDayItem.completed ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                {currentDayItem.completed
                  ? langDict.completedBadge || 'Completado'
                  : langDict.pendingBadge || 'Pendiente'}
              </Badge>
            </div>

            <div className="mb-1.5 flex items-center gap-2">
              <Sparkles size={19} className="shrink-0 text-tertiary" />
              <h4 className="font-heading text-[1.08rem] font-bold">
                {(langDict.challengeDayName || 'Día {day}').replace('{day}', String(currentDayItem.day))} (
                {currentDayItem.targetSec}s)
              </h4>
            </div>

            <p className="mb-4 text-[0.88rem] leading-relaxed text-muted-foreground">
              {(
                langDict.challengeDayInstruction ||
                'Dúchate con agua caliente normalmente. Al terminar, gira al agua fría y mantén la calma durante {seconds} segundos.'
              ).replace('{seconds}', String(currentDayItem.targetSec))}
            </p>

            <div className="mb-2 flex items-center justify-between text-[0.82rem]">
              <span className="text-muted-foreground">{langDict.challengeProgressLabel || 'Progreso del reto'}</span>
              <span className="font-semibold text-primary">
                {completedCount}/20 ({progressPercent}%)
              </span>
            </div>
            <Progress
              value={progressPercent}
              className="mb-5 h-2.5 bg-foreground/10"
              aria-label={langDict.challengeProgressLabel || 'Progreso del reto'}
            />

            {/* The protagonist wears the deep Verdigrís pair from the
              canonical tokens, not primary-container: that container is
              the deep pair in the dark theme but the soft pastel seat in
              Mineral, where the preview keeps this CTA deep (audit D2 —
              the same A3 pattern the hub fixed in P1). */}
            <Button
              type="button"
              size="lg-pill-bold"
              className="w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
              onClick={() => requestStartDaySession(currentDayItem)}
            >
              <Play size={18} fill="currentColor" />
              <span>{langDict.continueChallengeBtn || 'Continuar'}</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 flex w-full flex-col gap-3.5">
        {weeks.map((w) => (
          <Card key={w.number} className="w-full corner-squircle glass-elevated [--card-spacing:--spacing(3.5)]">
            <CardContent>
              <h4 className={`mb-3 flex items-center gap-1.5 text-[0.92rem] font-semibold ${w.toneClass}`}>
                <Snowflake size={16} />
                <span>{w.title}</span>
              </h4>

              <div className="grid grid-cols-5 gap-[0.45rem]">
                {w.days.map((d) => {
                  const isSelected = d.day === selectedDay;
                  return (
                    <button
                      type="button"
                      key={d.day}
                      onClick={() => setSelectedDay(d.day)}
                      className={`flex h-20 cursor-pointer flex-col items-center justify-center gap-[0.2rem] rounded-2xl corner-squircle px-0.5 py-[0.55rem] transition-all ${
                        d.completed
                          ? 'border border-primary/30 bg-primary-container/60'
                          : isSelected
                            ? 'border-2 border-tertiary bg-tertiary/10'
                            : 'border border-foreground/10 bg-foreground/[0.03] hover:bg-foreground/[0.06]'
                      }`}
                    >
                      <span className="text-[0.82rem] font-bold">D{d.day}</span>
                      <span className={`text-[0.65rem] ${d.completed ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {d.targetSec}s
                      </span>
                      {d.completed ? (
                        <CheckCircle2 size={15} className="fill-primary text-primary-foreground" />
                      ) : (
                        <div
                          className={`mt-[4px] mb-[5px] size-1.5 rounded-full ${isSelected ? 'bg-tertiary' : 'bg-muted-foreground/50'}`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="px-2 pt-3 pb-6 text-center">
        <button
          type="button"
          onClick={() => {
            const msg = langDict.resetChallengeConfirm || '¿Deseas reiniciar el Reto de 20 Días al Día 1?';
            const confirmed =
              typeof window !== 'undefined' && typeof window.confirm === 'function' ? window.confirm(msg) : true;
            if (confirmed) {
              resetChallenge();
              refreshData();
            }
          }}
          className="inline-flex h-8 cursor-pointer items-center gap-[0.45rem] rounded-[0.75rem] corner-squircle border border-destructive/35 bg-destructive/10 px-[1.1rem] text-sm font-semibold text-destructive transition-all hover:bg-destructive/15"
        >
          <RotateCcw size={15} />
          <span>{langDict.resetChallengeBtn || 'Reiniciar Reto al Día 1'}</span>
        </button>
      </div>
    </div>
  );
};

export default ChallengesScreen;
