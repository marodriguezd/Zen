import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import { CheckCircle2, Play, Pause, RotateCcw, Flame, Snowflake, ShieldAlert, Sparkles, Wind } from 'lucide-react';
import {
  loadWimHofStore,
  type ChallengeDay,
  updateChallengeDay,
  resetChallenge,
  recordColdSession,
} from '../services/zenStore';
import { BreathingSphere } from './BreathingSphere';
import {
  playTransitionCue,
  playCompletionFanfare,
  playCountdownBeep,
  playWaterMilestoneCue,
  playPrepCountdownCue,
} from '../services/zenAudioService';
import { enableKeepAwake, disableKeepAwake, triggerHaptic } from '../services/nativeService';
import { platformStorage } from '../platform/storage';
import type { ZenPauseSessionDetail, ZenSessionStateDetail } from '../types/events';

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

  const currentDayItem = storeData.challengeDays.find((d) => d.day === selectedDay) || storeData.challengeDays[0];
  const completedCount = storeData.challengeDays.filter((d) => d.completed).length;
  const progressPercent = Math.round((completedCount / 20) * 100);

  const weeks = [
    {
      number: 1,
      title: langDict.week1Title || 'Semana 1: Adaptación (15s)',
      days: storeData.challengeDays.slice(0, 5),
    },
    {
      number: 2,
      title: langDict.week2Title || 'Semana 2: Resiliencia (30s)',
      days: storeData.challengeDays.slice(5, 10),
    },
    {
      number: 3,
      title: langDict.week3Title || 'Semana 3: Fortaleza (45s)',
      days: storeData.challengeDays.slice(10, 15),
    },
    {
      number: 4,
      title: langDict.week4Title || 'Semana 4: Maestría (60s)',
      days: storeData.challengeDays.slice(15, 20),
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

    return (
      <div
        className="screen active"
        style={{
          justifyContent: 'space-evenly',
          paddingTop: 'calc(1.2rem + env(safe-area-inset-top, 0px))',
          paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
          paddingLeft: 'calc(1rem + env(safe-area-inset-left, 0px))',
          paddingRight: 'calc(1rem + env(safe-area-inset-right, 0px))',
        }}
      >
        <div className="round-info" style={{ color: 'var(--zen-warm-amber, #ff7a00)', fontWeight: 700 }}>
          {langDict.challengeTitle || 'Reto de 20 Días'} •{' '}
          {(langDict.challengeDayName || 'Día {day}').replace('{day}', String(currentDayItem.day))}
        </div>

        <div
          className="instruction"
          style={{
            color: sessionStage === 'prep' ? 'var(--zen-warm-amber, #ff7a00)' : 'var(--zen-cold-blue, #00d2ff)',
            fontSize: '1.3rem',
            fontWeight: 700,
            minHeight: '2rem',
          }}
        >
          {instructionTitle}
        </div>

        {sessionStage === 'cold' && (
          <button
            type="button"
            onClick={togglePacing}
            className={`pacing-toggle-btn ${isPacingActive ? 'active' : ''}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: isPacingActive ? 'rgba(0, 210, 255, 0.2)' : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${isPacingActive ? 'var(--zen-cold-blue, #00d2ff)' : 'rgba(255, 255, 255, 0.15)'}`,
              color: isPacingActive ? '#00d2ff' : 'var(--color-muted)',
              padding: '0.25rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              margin: '0 auto',
              transition: 'all 0.2s ease',
            }}
            title={langDict.pacingActiveDesc || 'Ritmo 4s/6s activo para calmar el reflejo de jadeo'}
          >
            <Wind size={13} />
            <span>
              {langDict.pacingToggleLabel || 'Ritmo 4s/6s'}: {isPacingActive ? 'ON' : 'OFF'}
            </span>
          </button>
        )}

        <BreathingSphere
          phase={sessionStage === 'prep' ? 'hot' : 'cold'}
          scale={sphereScale}
          durationMs={durationMs}
          easing={easing}
          isPulsing={isPlaying && !isPacingActive}
          progress={sessionStage === 'prep' ? Math.min(100, Math.max(0, ((5 - prepCountdown) / 5) * 100)) : ringPercent}
          icon={sessionStage === 'prep' ? <Flame size={52} color="white" /> : <Snowflake size={52} color="white" />}
          onClick={handleTogglePlayPause}
          ariaLabel={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
        />

        <div
          className="timer-display"
          aria-live="polite"
          style={{ margin: '0.4rem 0', color: 'var(--color-text)', fontWeight: 800 }}
        >
          {sessionStage === 'prep' ? `${prepCountdown}s` : `${timeLeft}s`}
        </div>

        <div style={{ fontSize: '0.85rem', color: 'var(--color-muted)', textAlign: 'center' }}>
          {sessionStage === 'prep'
            ? langDict.prepCountdownSubtitle || 'Deja el móvil en un lugar seco y seguro. El agua fría comienza pronto.'
            : langDict.horseStanceGuide || 'Respira hondo y calmado, relaja los hombros y abraza el frío.'}
        </div>

        {sessionStage === 'prep' && (
          <button
            type="button"
            className="start-button"
            style={{ padding: '0.45rem 1.2rem', fontSize: '0.85rem', maxWidth: '220px', margin: '0 auto' }}
            onClick={skipPrep}
          >
            {langDict.skipPrepBtn || 'Entrar ya'}
          </button>
        )}

        <div
          className="controls-panel"
          style={{ marginTop: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}
        >
          <button
            type="button"
            className="control-btn"
            title={langDict.cancelBtn || 'Cancelar'}
            aria-label={langDict.cancelBtn || 'Cancelar'}
            onClick={stopDaySession}
          >
            <RotateCcw size={22} />
          </button>
          <button
            type="button"
            className="control-btn primary-btn"
            onClick={handleTogglePlayPause}
            title={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
            aria-label={isPlaying ? langDict.pauseLabel || 'Pausa' : langDict.resumeLabel || 'Reanudar'}
          >
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="screen"
      style={{
        justifyContent: 'flex-start',
        overflowY: 'auto',
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
        paddingTop: 'calc(0.85rem + env(safe-area-inset-top, 0px))',
        paddingBottom: '3.5rem',
        paddingLeft: 'calc(1rem + env(safe-area-inset-left, 0px))',
        paddingRight: 'calc(1rem + env(safe-area-inset-right, 0px))',
      }}
    >
      {pendingSafetyDay && (
        <div
          className="glass-card"
          role="alert"
          style={{
            width: '100%',
            marginBottom: '1.2rem',
            border: '1px solid var(--zen-danger-red, #e74c3c)',
            boxShadow: '0 4px 20px rgba(231, 76, 60, 0.18)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.6rem',
              color: 'var(--zen-danger-red, #e74c3c)',
            }}
          >
            <ShieldAlert size={20} style={{ flexShrink: 0 }} />
            <h4 style={{ margin: 0, fontSize: '1rem' }}>
              {langDict.safetyWarningTitle || 'Aviso de salud y seguridad'}
            </h4>
          </div>
          <p style={{ fontSize: '0.85rem', lineHeight: 1.55, color: 'var(--color-text, #e2e8f0)', margin: '0 0 1rem' }}>
            {langDict.safetyWarningShort ||
              'Nunca practiques apnea ni hiperventilación dentro del agua, conduciendo o de pie: podrías perder el conocimiento. Consulta a un médico antes de practicar si tienes problemas cardiovasculares, epilepsia o estás en embarazo.'}
          </p>
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              className="start-button"
              onClick={acknowledgeSafetyAndStart}
              style={{
                flex: 1,
                background: 'linear-gradient(135deg, var(--zen-warm-amber, #ff7a00), var(--zen-cold-blue, #00d2ff))',
                color: '#fff',
                fontWeight: 700,
              }}
            >
              {langDict.safetyAckBtn || 'Entendido'}
            </button>
            <button
              type="button"
              className="start-button"
              onClick={() => setPendingSafetyDay(null)}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                color: 'var(--color-muted)',
                fontWeight: 600,
              }}
            >
              {langDict.cancelBtn || 'Continuar'}
            </button>
          </div>
        </div>
      )}

      <div className="glass-card streak-card" style={{ width: '100%', marginBottom: '1rem' }}>
        <div className="streak-info">
          <div className="streak-flame" style={{ fontSize: '2.4rem' }}>
            ❄️
          </div>
          <div className="streak-text">
            <h3 style={{ margin: 0, fontSize: '1.3rem' }}>{langDict.challengeTitle || 'Reto de 20 Días'}</h3>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--color-muted)' }}>
              {langDict.challengeSubtitle || '4 semanas de adaptación al agua fría'}
            </p>
          </div>
        </div>
        <div
          className="routine-badge"
          style={{ background: 'rgba(0, 240, 255, 0.2)', color: 'var(--zen-primary-cyan, #00f0ff)' }}
        >
          {completedCount}/20 ({progressPercent}%)
        </div>
      </div>

      <div
        className="glass-card"
        style={{
          width: '100%',
          marginBottom: '1.2rem',
          border: '1px solid var(--zen-warm-amber, #ff7a00)',
          boxShadow: '0 4px 20px rgba(255, 122, 0, 0.15)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} color="var(--zen-warm-amber, #ff7a00)" />
            <h4 style={{ margin: 0, fontSize: '1.1rem' }}>
              {(langDict.challengeDayName || 'Día {day}').replace('{day}', String(currentDayItem.day))} (
              {currentDayItem.targetSec}s)
            </h4>
          </div>
          <span
            style={{
              fontSize: '0.75rem',
              padding: '0.2rem 0.6rem',
              borderRadius: '12px',
              background: currentDayItem.completed ? 'rgba(46, 204, 113, 0.2)' : 'rgba(255, 157, 0, 0.2)',
              color: currentDayItem.completed ? '#2ecc71' : '#ff9d00',
              fontWeight: 600,
            }}
          >
            {currentDayItem.completed ? langDict.completedBadge || 'Completado' : langDict.pendingBadge || 'Pendiente'}
          </span>
        </div>

        <p style={{ fontSize: '0.85rem', color: 'var(--color-muted)', margin: '0.4rem 0 1rem' }}>
          {(
            langDict.challengeDayInstruction ||
            'Dúchate con agua caliente normalmente. Al terminar, gira al agua fría y mantén la calma durante {seconds} segundos.'
          ).replace('{seconds}', String(currentDayItem.targetSec))}
        </p>

        <button
          type="button"
          className="start-button"
          onClick={() => requestStartDaySession(currentDayItem)}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, var(--zen-warm-amber, #ff7a00), var(--zen-cold-blue, #00d2ff))',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <Play size={18} fill="currentColor" />
          <span>
            {(langDict.startChallengeDayLabel || 'Iniciar Día {day}').replace('{day}', String(currentDayItem.day))} (
            {currentDayItem.targetSec}s)
          </span>
        </button>
      </div>

      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.85rem', marginBottom: '1.5rem' }}>
        {weeks.map((w) => (
          <div
            key={w.number}
            className="glass-card"
            style={{ width: '100%', border: '1px solid rgba(255, 255, 255, 0.08)', padding: '0.85rem' }}
          >
            <h4
              style={{
                margin: '0 0 0.75rem',
                fontSize: '0.92rem',
                color: 'var(--zen-teal-primary, #00a896)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Snowflake size={16} />
              <span>{w.title}</span>
            </h4>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.45rem' }}>
              {w.days.map((d) => {
                const isSelected = d.day === selectedDay;
                return (
                  <button
                    type="button"
                    key={d.day}
                    onClick={() => setSelectedDay(d.day)}
                    style={{
                      background: d.completed
                        ? 'linear-gradient(135deg, rgba(46, 204, 113, 0.28), rgba(0, 168, 150, 0.2))'
                        : isSelected
                          ? 'rgba(255, 122, 0, 0.22)'
                          : 'rgba(255, 255, 255, 0.03)',
                      border: isSelected
                        ? '2px solid var(--zen-warm-amber, #ff7a00)'
                        : d.completed
                          ? '1px solid rgba(46, 204, 113, 0.55)'
                          : '1px solid rgba(255, 255, 255, 0.06)',
                      boxShadow: d.completed ? '0 2px 8px rgba(46, 204, 113, 0.15)' : 'none',
                      borderRadius: 'var(--zen-radius-squircle-sm, 12px)',
                      padding: '0.55rem 0.2rem',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.2rem',
                      cursor: 'pointer',
                      color: 'var(--color-text)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>D{d.day}</span>
                    <span
                      style={{
                        fontSize: '0.65rem',
                        color: d.completed ? 'var(--color-text)' : 'var(--color-muted)',
                      }}
                    >
                      {d.targetSec}s
                    </span>
                    {d.completed ? (
                      <CheckCircle2 size={15} fill="#2ecc71" color="#0a0e13" />
                    ) : (
                      <div
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          background: isSelected
                            ? 'var(--zen-warm-amber, #ff7a00)'
                            : 'var(--zen-text-tertiary, #55687d)',
                          margin: '4px 0 5px',
                        }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', padding: '0.75rem 0.5rem 1.5rem' }}>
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
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            background: 'rgba(231, 76, 60, 0.08)',
            border: '1px solid rgba(231, 76, 60, 0.35)',
            color: 'rgba(255, 120, 100, 0.95)',
            padding: '0.55rem 1.1rem',
            borderRadius: '0.85rem',
            fontSize: '0.82rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            textDecoration: 'none',
          }}
        >
          <RotateCcw size={15} />
          <span>{langDict.resetChallengeBtn || 'Reiniciar Reto al Día 1'}</span>
        </button>
      </div>
    </div>
  );
};

export default ChallengesScreen;
