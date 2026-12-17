import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playCompletionFanfare,
  playCountdownBeep,
  playTransitionCue,
  playWaterMilestoneCue,
  triggerHaptic,
} from '../../services/zenAudioService';
import { type HydroConfig, loadHydroConfig } from './config';
import { addHydroSession } from './history';

export type HydroPhase = 'idle' | 'hot' | 'cold' | 'finished' | 'stats';

export interface HydroRoundResult {
  round: number;
  hotDuration: number;
  coldDuration: number;
}

const vibrate = (pattern: number | number[]) => {
  triggerHaptic('medium', pattern).catch(() => {});
};

export function useHydroSession() {
  const [config, setConfig] = useState<HydroConfig>(loadHydroConfig);
  const [phase, setPhase] = useState<HydroPhase>('idle');
  const [currentRound, setCurrentRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [roundResults, setRoundResults] = useState<HydroRoundResult[]>([]);
  const [savedSessionId, setSavedSessionId] = useState<string | null>(null);

  const intervalRef = useRef<number | null>(null);
  const phaseStartRef = useRef<number | null>(null);
  const accumulatedMsRef = useRef(0);
  const targetSecRef = useRef(0);
  const secondsInPhaseRef = useRef(0);
  const lastWarningRef = useRef<number | null>(null);
  const lastMilestoneRef = useRef<number | null>(null);
  const savedRef = useRef(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const configRef = useRef(config);
  configRef.current = config;

  const stopTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const resetSession = useCallback(() => {
    setPhase('idle');
    setCurrentRound(1);
    setTimeLeft(0);
    setIsPlaying(false);
    setRoundResults([]);
  }, []);

  const finishSession = useCallback(() => {
    stopTimer();
    setIsPlaying(false);
    phaseStartRef.current = null;
    accumulatedMsRef.current = 0;
    playCompletionFanfare(configRef.current.volume);
    vibrate([500, 200, 500, 200, 1000]);
    setPhase('finished');
  }, [stopTimer]);

  const logPhaseDuration = useCallback((round: number, isHot: boolean, duration: number) => {
    setRoundResults((prev) => {
      const idx = prev.findIndex((r) => r.round === round);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          hotDuration: isHot ? duration : updated[idx].hotDuration,
          coldDuration: !isHot ? duration : updated[idx].coldDuration,
        };
        return updated;
      }
      return [...prev, { round, hotDuration: isHot ? duration : 0, coldDuration: !isHot ? duration : 0 }];
    });
  }, []);

  const transitionToNext = useCallback(
    (completedNaturally = false) => {
      stopTimer();
      const cfg = configRef.current;
      const isHot = phaseRef.current === 'hot';
      const durationLogged = completedNaturally
        ? targetSecRef.current
        : Math.min(targetSecRef.current, secondsInPhaseRef.current);
      logPhaseDuration(currentRound, isHot, durationLogged);

      accumulatedMsRef.current = 0;
      lastWarningRef.current = null;
      lastMilestoneRef.current = null;
      phaseStartRef.current = performance.now();
      secondsInPhaseRef.current = 0;

      if (isHot) {
        playTransitionCue('cold', cfg.volume);
        vibrate([300, 100, 300]);
        setPhase('cold');
        setTimeLeft(cfg.coldDuration);
        targetSecRef.current = cfg.coldDuration;
      } else if (currentRound < cfg.rounds) {
        playTransitionCue('hot', cfg.volume);
        vibrate([300, 100, 300]);
        setCurrentRound((r) => r + 1);
        if (cfg.hotDuration > 0) {
          setPhase('hot');
          setTimeLeft(cfg.hotDuration);
          targetSecRef.current = cfg.hotDuration;
        } else {
          setPhase('cold');
          setTimeLeft(cfg.coldDuration);
          targetSecRef.current = cfg.coldDuration;
        }
      } else {
        finishSession();
      }
    },
    [currentRound, stopTimer, logPhaseDuration, finishSession],
  );

  const start = useCallback(() => {
    const cfg = loadHydroConfig();
    setConfig(cfg);
    resetSession();
    setIsPlaying(true);
    setCurrentRound(1);
    secondsInPhaseRef.current = 0;
    accumulatedMsRef.current = 0;
    lastWarningRef.current = null;
    lastMilestoneRef.current = null;
    const initialPhase = cfg.hotDuration > 0 ? 'hot' : 'cold';
    const initialDuration = initialPhase === 'hot' ? cfg.hotDuration : cfg.coldDuration;
    targetSecRef.current = initialDuration;
    setPhase(initialPhase);
    setTimeLeft(initialDuration);
    phaseStartRef.current = performance.now();
  }, [resetSession]);

  const stopSession = useCallback(() => {
    stopTimer();
    setIsPlaying(false);
    phaseStartRef.current = null;
    accumulatedMsRef.current = 0;
    targetSecRef.current = 0;
    secondsInPhaseRef.current = 0;
    lastMilestoneRef.current = null;
    resetSession();
  }, [stopTimer, resetSession]);

  const skipPhase = useCallback(() => transitionToNext(false), [transitionToNext]);

  const finishEarly = useCallback(() => {
    if (phaseRef.current === 'hot' || phaseRef.current === 'cold') {
      const durationLogged = Math.min(targetSecRef.current, secondsInPhaseRef.current);
      if (durationLogged > 0) {
        logPhaseDuration(currentRound, phaseRef.current === 'hot', durationLogged);
      }
    }
    finishSession();
  }, [currentRound, logPhaseDuration, finishSession]);

  const togglePlaying = useCallback(() => setIsPlaying((p) => !p), []);
  const showStats = useCallback(() => setPhase('stats'), []);
  const hideStats = useCallback(() => setPhase('idle'), []);

  useEffect(() => {
    const isActive = phase === 'hot' || phase === 'cold';
    window.dispatchEvent(
      new CustomEvent('zen-session-state', { detail: { active: isActive, isPlaying, app: 'hydro' } }),
    );
  }, [phase, isPlaying]);

  useEffect(() => {
    const handlePauseSession = (e: Event) => {
      const detail = (e as CustomEvent<{ pause?: boolean; exit?: boolean }>).detail;
      if (detail?.exit) {
        resetSession();
      } else if (typeof detail?.pause === 'boolean') {
        if (detail.pause) {
          setIsPlaying(false);
        } else if (phaseRef.current === 'hot' || phaseRef.current === 'cold') {
          setIsPlaying(true);
        }
      }
    };
    window.addEventListener('zen-pause-session', handlePauseSession);
    return () => window.removeEventListener('zen-pause-session', handlePauseSession);
  }, [resetSession]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: currentRound rearma el temporizador al cambiar de ronda, como en el temporizador vendored
  useEffect(() => {
    if (isPlaying && (phase === 'hot' || phase === 'cold')) {
      if (targetSecRef.current <= 0) {
        targetSecRef.current = phase === 'hot' ? configRef.current.hotDuration : configRef.current.coldDuration;
      }
      phaseStartRef.current = performance.now();

      intervalRef.current = window.setInterval(() => {
        if (!phaseStartRef.current) return;
        const now = performance.now();
        const currentPhaseMs = accumulatedMsRef.current + (now - phaseStartRef.current);
        const elapsedSec = Math.floor(currentPhaseMs / 1000);
        const remaining = Math.max(0, targetSecRef.current - elapsedSec);

        secondsInPhaseRef.current = Math.min(targetSecRef.current, elapsedSec);
        setTimeLeft(remaining);

        // QA 1.1.2 (12 Dec 2026): the old 15 s milestone cadence was annoying; milestones now fire every 60 s.
        if (
          phase === 'cold' &&
          elapsedSec > 0 &&
          elapsedSec % 60 === 0 &&
          elapsedSec !== lastMilestoneRef.current &&
          remaining > 5
        ) {
          lastMilestoneRef.current = elapsedSec;
          playWaterMilestoneCue(configRef.current.volume, elapsedSec);
          vibrate([150, 100, 250]);
        }

        if (remaining <= 5 && remaining > 0 && remaining !== lastWarningRef.current) {
          lastWarningRef.current = remaining;
          playCountdownBeep(configRef.current.volume, remaining);
          vibrate(100);
        }
      }, 200);
    } else {
      if (phaseStartRef.current) {
        accumulatedMsRef.current += performance.now() - phaseStartRef.current;
        phaseStartRef.current = null;
      }
      stopTimer();
    }

    return () => stopTimer();
  }, [isPlaying, phase, currentRound, stopTimer]);

  useEffect(() => {
    if (isPlaying && (phase === 'hot' || phase === 'cold') && timeLeft === 0) {
      transitionToNext(true);
    }
  }, [isPlaying, phase, timeLeft, transitionToNext]);

  // --- Finish: persist the session through the hub's channel ---
  useEffect(() => {
    if (phase === 'finished' && !savedRef.current) {
      savedRef.current = true;
      const totalColdTime = roundResults.reduce((acc, r) => acc + r.coldDuration, 0);
      const totalTime = roundResults.reduce((acc, r) => acc + r.hotDuration + r.coldDuration, 0);
      const id = addHydroSession({
        rounds: roundResults.length || config.rounds,
        hotDuration: config.hotDuration,
        coldDuration: config.coldDuration,
        totalColdTime,
        totalTime,
        waterTemp: undefined,
        tempUnit: 'C',
        sensations: [],
      });
      setSavedSessionId(id);
    }
    if (phase === 'idle') {
      savedRef.current = false;
      setSavedSessionId(null);
    }
  }, [phase, roundResults, config]);

  return {
    config,
    phase,
    currentRound,
    timeLeft,
    isPlaying,
    roundResults,
    savedSessionId,
    start,
    stopSession,
    skipPhase,
    finishEarly,
    togglePlaying,
    resetSession,
    showStats,
    hideStats,
  };
}

export type HydroSession = ReturnType<typeof useHydroSession>;
