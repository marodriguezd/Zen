import { useCallback, useEffect, useRef, useState } from 'react';
import {
  playExhaleCue,
  playInhaleCue,
  playLastBreathCue,
  playLastBreathWarningCue,
  playPersonalBestCue,
  playRecoveryCue,
  playRetentionMinuteCue,
  playTargetReachedCue,
} from '../../services/zenAudioService';
import { type BreathingConfig, getConfigTimings, loadBreathingConfig } from './config';
import { addBreathingSession, historicalBestRetention } from './history';

export type BreathingPhase = 'idle' | 'breathing' | 'retention' | 'recovery' | 'finished' | 'stats';
export type BreathSubPhase = 'inhale' | 'exhale' | 'idle';
export type RecoverySubPhase = 'inhaling' | 'holding' | 'exhaling' | 'idle';

export interface RoundResult {
  round: number;
  retentionTime: number;
}

const RECOVERY_INHALE_MS = 3000;
const RECOVERY_EXHALE_MS = 3000;

export function useBreathingSession() {
  const [config, setConfig] = useState<BreathingConfig>(loadBreathingConfig);
  const [phase, setPhase] = useState<BreathingPhase>('idle');
  const [currentRound, setCurrentRound] = useState(1);
  const [currentBreath, setCurrentBreath] = useState(0);
  const [retentionTime, setRetentionTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [breathSubPhase, setBreathSubPhase] = useState<BreathSubPhase>('idle');
  const [recoverySubPhase, setRecoverySubPhase] = useState<RecoverySubPhase>('idle');
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [isNewPb, setIsNewPb] = useState(false);
  const [recoveryDisplay, setRecoveryDisplay] = useState(3);
  const [recoveryProgress, setRecoveryProgress] = useState(0);
  const [sessionDuration, setSessionDuration] = useState<number | null>(null);
  const [savedSessionId, setSavedSessionId] = useState<string | null>(null);

  const timings = getConfigTimings(config);

  const activeAccumMsRef = useRef(0);
  const activeSegmentStartRef = useRef<number | null>(null);
  const savedRef = useRef(false);

  const getSessionActiveSeconds = useCallback(() => {
    let ms = activeAccumMsRef.current;
    if (activeSegmentStartRef.current !== null) {
      ms += performance.now() - activeSegmentStartRef.current;
    }
    return Math.round(ms / 1000);
  }, []);

  const resetSession = useCallback(() => {
    setPhase('idle');
    setCurrentRound(1);
    setCurrentBreath(0);
    setRetentionTime(0);
    setIsPlaying(false);
    setIsPaused(false);
    setBreathSubPhase('idle');
    setRecoverySubPhase('idle');
    setRoundResults([]);
    activeAccumMsRef.current = 0;
    activeSegmentStartRef.current = null;
  }, []);

  const start = useCallback(() => {
    setConfig(loadBreathingConfig());
    setIsPlaying(true);
    setCurrentRound(1);
    setCurrentBreath(0);
    setRoundResults([]);
    setPhase('breathing');
  }, []);

  const togglePause = useCallback(() => setIsPaused((p) => !p), []);

  const finishEarly = useCallback(() => {
    setIsPlaying(false);
    setPhase('finished');
  }, []);

  useEffect(() => {
    const isActivePhase = phase === 'breathing' || phase === 'retention' || phase === 'recovery';
    if (isActivePhase && !isPaused) {
      if (activeSegmentStartRef.current === null) {
        activeSegmentStartRef.current = performance.now();
      }
    } else if (activeSegmentStartRef.current !== null) {
      activeAccumMsRef.current += performance.now() - activeSegmentStartRef.current;
      activeSegmentStartRef.current = null;
    }
  }, [phase, isPaused]);

  useEffect(() => {
    const isActive = phase === 'breathing' || phase === 'retention' || phase === 'recovery';
    window.dispatchEvent(
      new CustomEvent('zen-session-state', { detail: { active: isActive, isPaused, app: 'bubble' } }),
    );
  }, [phase, isPaused]);

  useEffect(() => {
    const handlePauseSession = (e: Event) => {
      const detail = (e as CustomEvent<{ pause?: boolean; exit?: boolean }>).detail;
      if (detail?.exit) {
        resetSession();
        return;
      }
      if (typeof detail?.pause === 'boolean') {
        setIsPaused(detail.pause);
      }
    };
    window.addEventListener('zen-pause-session', handlePauseSession);
    return () => window.removeEventListener('zen-pause-session', handlePauseSession);
  }, [resetSession]);

  // --- Breathing phase timer (monotonic marks, never tick counting) ---
  const breathRef = useRef(0);
  const breathStartRef = useRef<number | null>(null);
  const breathAccumRef = useRef(0);
  const breathFrameRef = useRef<number | null>(null);
  const subPhaseRef = useRef<BreathSubPhase>('idle');
  const lastBreathWarnedRef = useRef<string | null>(null);

  const stopBreathLoop = useCallback(() => {
    if (breathFrameRef.current !== null) {
      cancelAnimationFrame(breathFrameRef.current);
      breathFrameRef.current = null;
    }
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: currentRound reinicia el ciclo al cambiar de ronda, como en el temporizador vendored
  useEffect(() => {
    if (!isPlaying || phase !== 'breathing') {
      breathRef.current = 0;
      breathAccumRef.current = 0;
      breathStartRef.current = null;
      subPhaseRef.current = 'idle';
      lastBreathWarnedRef.current = null;
      setBreathSubPhase('idle');
    }
  }, [isPlaying, phase, currentRound]);

  // currentRound is a real dependency of this effect: changing round
  // re-arms the loop, as in the vendored timer, and the last-breath
  // warning key is built from it.
  useEffect(() => {
    if (!isPlaying || phase !== 'breathing') {
      stopBreathLoop();
      return;
    }
    if (isPaused) {
      if (breathStartRef.current !== null) {
        breathAccumRef.current += performance.now() - breathStartRef.current;
        breathStartRef.current = null;
      }
      stopBreathLoop();
      return;
    }

    const totalBreathMs = timings.inhale + timings.exhale;

    // Last-breath warning (21 Dec 2026): exactly once per round, at the
    // inhale onset of breath number config.breaths, so the final breath
    // is known by ear before the retention — the inhale/exhale chimes of
    // that breath still play; the warning is added, not a substitute.
    // Keyed by round+breath because the inhale onset is reached through
    // two paths (the first tick's `!== 'inhale'` branch for breath 1 —
    // which is also the last when config.breaths === 1 — and the loop
    // advance for every later breath) and a pause/resume mid-breath
    // must never repeat it. Skipping to retention creates no natural
    // last breath, so it never warns.
    const warnIfLastBreath = () => {
      if (breathRef.current !== config.breaths) return;
      const key = `${currentRound}:${breathRef.current}`;
      if (lastBreathWarnedRef.current === key) return;
      lastBreathWarnedRef.current = key;
      playLastBreathWarningCue(config.volume);
    };

    if (breathStartRef.current === null) {
      breathStartRef.current = performance.now();
      if (breathRef.current === 0) {
        breathRef.current = 1;
        setCurrentBreath(1);
        // Deliberately do NOT set the 'inhale' sub-phase here. When a round
        // starts right after a full recovery, the exercise screen remounts in
        // the same frame; a synchronous 'inhale' would make the sphere's first
        // computed style already the inhale target, so its CSS transition
        // never fires and the capsule sits frozen at full size for the whole
        // first inhale (device QA 1.1.2). The first tick applies the inhale
        // through its `!== 'inhale'` branch, once the mounted sphere has
        // painted at its idle scale — the same path every later breath takes.
      }
    }

    const tick = () => {
      if (breathStartRef.current === null) return;
      const elapsed = breathAccumRef.current + (performance.now() - breathStartRef.current);

      if (elapsed < timings.inhale) {
        if (subPhaseRef.current !== 'inhale') {
          subPhaseRef.current = 'inhale';
          setBreathSubPhase('inhale');
          playInhaleCue(config.volume, timings.inhale);
          warnIfLastBreath();
        }
      } else if (elapsed < totalBreathMs) {
        if (subPhaseRef.current !== 'exhale') {
          subPhaseRef.current = 'exhale';
          setBreathSubPhase('exhale');
          playExhaleCue(config.volume, timings.exhale);
        }
      } else {
        breathAccumRef.current = 0;
        breathStartRef.current = performance.now();
        if (breathRef.current >= config.breaths) {
          stopBreathLoop();
          breathRef.current = 0;
          breathAccumRef.current = 0;
          breathStartRef.current = null;
          subPhaseRef.current = 'idle';
          setBreathSubPhase('idle');
          setRetentionTime(0);
          setPhase('retention');
          playLastBreathCue(config.volume);
          return;
        }
        breathRef.current += 1;
        setCurrentBreath(breathRef.current);
        subPhaseRef.current = 'inhale';
        setBreathSubPhase('inhale');
        playInhaleCue(config.volume, timings.inhale);
        warnIfLastBreath();
      }

      breathFrameRef.current = requestAnimationFrame(tick);
    };

    breathFrameRef.current = requestAnimationFrame(tick);
    return () => stopBreathLoop();
  }, [
    isPlaying,
    isPaused,
    phase,
    currentRound,
    config.breaths,
    config.volume,
    timings.inhale,
    timings.exhale,
    stopBreathLoop,
  ]);

  const skipToRetention = useCallback(() => {
    setRetentionTime(0);
    setPhase('retention');
  }, []);

  // --- Retention phase timer ---
  const retStartRef = useRef<number | null>(null);
  const retAccumRef = useRef(0);
  const lastBeepMinuteRef = useRef(0);
  const targetReachedRef = useRef(false);
  const pbReachedRef = useRef(false);
  const historicalBestRef = useRef(0);

  useEffect(() => {
    let animFrame: number | null = null;

    if (phase === 'retention') {
      if (retStartRef.current === null && retAccumRef.current === 0) {
        lastBeepMinuteRef.current = 0;
        targetReachedRef.current = false;
        pbReachedRef.current = false;
        setIsNewPb(false);
        setRetentionTime(0);
        historicalBestRef.current = historicalBestRetention();
      }

      if (isPaused) {
        if (retStartRef.current !== null) {
          retAccumRef.current += Math.max(0, performance.now() - retStartRef.current);
          retStartRef.current = null;
        }
        return;
      }

      if (retStartRef.current === null) {
        retStartRef.current = performance.now();
      }

      const tick = () => {
        if (retStartRef.current === null) return;
        const totalSec = Math.floor((retAccumRef.current + (performance.now() - retStartRef.current)) / 1000);
        setRetentionTime(totalSec);

        if (config.targetRetentionSec > 0 && totalSec >= config.targetRetentionSec && !targetReachedRef.current) {
          targetReachedRef.current = true;
          playTargetReachedCue(config.volume);
        }

        if (historicalBestRef.current >= 30 && totalSec > historicalBestRef.current && !pbReachedRef.current) {
          pbReachedRef.current = true;
          setIsNewPb(true);
          playPersonalBestCue(config.volume);
        }

        const currentMinute = Math.floor(totalSec / 60);
        if (currentMinute > 0 && totalSec % 60 === 0 && currentMinute > lastBeepMinuteRef.current) {
          lastBeepMinuteRef.current = currentMinute;
          playRetentionMinuteCue(config.volume, currentMinute);
        }

        animFrame = requestAnimationFrame(tick);
      };

      animFrame = requestAnimationFrame(tick);
    } else {
      retStartRef.current = null;
      retAccumRef.current = 0;
      targetReachedRef.current = false;
      pbReachedRef.current = false;
      setIsNewPb(false);
    }

    return () => {
      if (animFrame !== null) cancelAnimationFrame(animFrame);
    };
  }, [phase, isPaused, config.volume, config.targetRetentionSec]);

  const finishRetention = useCallback(() => {
    const totalMs =
      retStartRef.current !== null
        ? retAccumRef.current + Math.max(0, performance.now() - retStartRef.current)
        : retAccumRef.current;
    const finalElapsed = Math.floor(totalMs / 1000);
    setRoundResults((prev) =>
      prev.some((r) => r.round === currentRound)
        ? prev
        : [...prev, { round: currentRound, retentionTime: finalElapsed }],
    );
    setPhase('recovery');
  }, [currentRound]);

  // --- Recovery phase timer ---
  const recStartRef = useRef<number | null>(null);
  const recAccumRef = useRef(0);
  const recFrameRef = useRef<number | null>(null);
  const recSoundRef = useRef({ inhale: false, hold: false, exhale: false });

  const finishRecovery = useCallback(() => {
    if (recFrameRef.current !== null) {
      cancelAnimationFrame(recFrameRef.current);
      recFrameRef.current = null;
    }
    setRecoverySubPhase('idle');
    if (currentRound >= config.rounds && config.rounds !== 11) {
      setPhase('finished');
    } else {
      setCurrentRound((r) => r + 1);
      setCurrentBreath(0);
      setPhase('breathing');
    }
  }, [currentRound, config.rounds]);

  useEffect(() => {
    if (phase !== 'recovery') {
      recStartRef.current = null;
      recAccumRef.current = 0;
      recSoundRef.current = { inhale: false, hold: false, exhale: false };
      return;
    }

    const holdDurationMs = (config.recoveryDurationSec || 15) * 1000;
    const totalRecoveryMs = RECOVERY_INHALE_MS + holdDurationMs + RECOVERY_EXHALE_MS;

    if (recStartRef.current === null && recAccumRef.current === 0) {
      recStartRef.current = performance.now();
      recSoundRef.current = { inhale: false, hold: false, exhale: false };
      setRecoverySubPhase('inhaling');
      setRecoveryDisplay(3);
    }

    if (isPaused) {
      if (recStartRef.current !== null) {
        recAccumRef.current += performance.now() - recStartRef.current;
        recStartRef.current = null;
      }
      return;
    }

    if (recStartRef.current === null) {
      recStartRef.current = performance.now();
    }

    const tick = () => {
      if (recStartRef.current === null) return;
      const elapsed = recAccumRef.current + (performance.now() - recStartRef.current);

      if (elapsed < RECOVERY_INHALE_MS) {
        if (!recSoundRef.current.inhale) {
          recSoundRef.current.inhale = true;
          playInhaleCue(config.volume, RECOVERY_INHALE_MS);
          setRecoverySubPhase('inhaling');
        }
        setRecoveryDisplay(Math.max(1, Math.ceil((RECOVERY_INHALE_MS - elapsed) / 1000)));
        setRecoveryProgress((elapsed / RECOVERY_INHALE_MS) * 100);
      } else if (elapsed < RECOVERY_INHALE_MS + holdDurationMs) {
        const holdElapsed = elapsed - RECOVERY_INHALE_MS;
        if (!recSoundRef.current.hold) {
          recSoundRef.current.hold = true;
          playRecoveryCue(config.volume);
          setRecoverySubPhase('holding');
        }
        setRecoveryDisplay(Math.max(0, Math.ceil((holdDurationMs - holdElapsed) / 1000)));
        setRecoveryProgress(((holdDurationMs - holdElapsed) / holdDurationMs) * 100);
      } else if (elapsed < totalRecoveryMs) {
        const exhaleElapsed = elapsed - (RECOVERY_INHALE_MS + holdDurationMs);
        if (!recSoundRef.current.exhale) {
          recSoundRef.current.exhale = true;
          playExhaleCue(config.volume, RECOVERY_EXHALE_MS);
          setRecoverySubPhase('exhaling');
        }
        setRecoveryDisplay(Math.max(1, Math.ceil((RECOVERY_EXHALE_MS - exhaleElapsed) / 1000)));
        setRecoveryProgress(0);
      } else {
        finishRecovery();
        return;
      }

      recFrameRef.current = requestAnimationFrame(tick);
    };

    recFrameRef.current = requestAnimationFrame(tick);
    return () => {
      if (recFrameRef.current !== null) cancelAnimationFrame(recFrameRef.current);
    };
  }, [phase, isPaused, config.volume, config.recoveryDurationSec, finishRecovery]);

  // --- Finish: persist the session through the hub's channel ---
  useEffect(() => {
    if (phase === 'finished' && !savedRef.current) {
      savedRef.current = true;
      const totalRetentionTime = roundResults.reduce((acc, r) => acc + r.retentionTime, 0);
      setSessionDuration(Math.max(getSessionActiveSeconds(), totalRetentionTime));
      const id = addBreathingSession({
        retentionSeconds: totalRetentionTime,
        retentionTimes: roundResults.map((r) => r.retentionTime),
        rounds: roundResults.length || config.rounds,
        speed: config.speed === 'custom' ? `custom-${config.customTime}` : config.speed,
        sensations: [],
      });
      setSavedSessionId(id);
    }
    if (phase === 'idle') {
      savedRef.current = false;
      setSavedSessionId(null);
      setSessionDuration(null);
    }
  }, [phase, roundResults, config, getSessionActiveSeconds]);

  const showStats = useCallback(() => setPhase('stats'), []);
  const hideStats = useCallback(() => setPhase('idle'), []);

  return {
    config,
    phase,
    currentRound,
    currentBreath,
    retentionTime,
    isPlaying,
    isPaused,
    breathSubPhase,
    recoverySubPhase,
    roundResults,
    isNewPb,
    recoveryDisplay,
    recoveryProgress,
    sessionDuration,
    savedSessionId,
    start,
    togglePause,
    resetSession,
    skipToRetention,
    finishRetention,
    finishRecovery,
    finishEarly,
    showStats,
    hideStats,
  };
}

export type BreathingSession = ReturnType<typeof useBreathingSession>;
