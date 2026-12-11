import type React from 'react';
import { useState, useEffect, useRef } from 'react';
import { X, Award, ShieldAlert } from 'lucide-react';
import { recordPushUpSession } from '../services/zenStore';
import { platformStorage } from '../platform/storage';
import { playRetentionMinuteCue, playCompletionFanfare } from '../services/zenAudioService';
import { enableKeepAwake, disableKeepAwake, triggerHaptic } from '../services/nativeService';

interface PushUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  langDict: Record<string, string>;
}

export const PushUpModal: React.FC<PushUpModalProps> = ({ isOpen, onClose, langDict }) => {
  // Health & safety gate (Block 4, audit finding 13): the first time the
  // push-up test is opened, the localized safety warning must be
  // acknowledged before the test can start. The acknowledgement persists
  // under `zen_safety_ack_pushups`; the full warning also stays available
  // at any time in the About modal.
  const [safetyAcked, setSafetyAcked] = useState<boolean>(
    () => platformStorage.getItem('zen_safety_ack_pushups') === 'true',
  );
  const [phase, setPhase] = useState<'idle' | 'holding' | 'finished'>('idle');
  const [pushUps, setPushUps] = useState(0);
  const [seconds, setSeconds] = useState(0);
  // Monotonic timer (Block 2, audit finding 19; AGENTS.md §2.4): elapsed
  // time accumulates in milliseconds from performance.now() deltas, so a
  // backgrounded app (rAF throttled/stopped) or a system clock change can
  // never skew the hold, and finishTest() can read the exact accumulated
  // value at the moment it is pressed instead of a possibly stale state.
  const accumMsRef = useRef(0);
  const segmentStartRef = useRef<number | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastChimeMinuteRef = useRef<number>(0);

  const currentElapsedMs = () => {
    if (segmentStartRef.current === null) return accumMsRef.current;
    return accumMsRef.current + (performance.now() - segmentStartRef.current);
  };

  useEffect(() => {
    if (isOpen) {
      // Re-read the persisted acknowledgement on every open: it may have
      // been granted in a previous session (or another hub surface).
      setSafetyAcked(platformStorage.getItem('zen_safety_ack_pushups') === 'true');
    }
    if (!isOpen) {
      setPhase('idle');
      setPushUps(0);
      setSeconds(0);
      accumMsRef.current = 0;
      segmentStartRef.current = null;
      lastChimeMinuteRef.current = 0;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      disableKeepAwake();
    }
  }, [isOpen]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: el bucle de apnea se rearma solo con phase; el tiempo vivo se acumula en refs y currentElapsedMs se deriva de ellos
  useEffect(() => {
    if (phase !== 'holding') {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    segmentStartRef.current = performance.now();
    lastChimeMinuteRef.current = 0;
    enableKeepAwake();

    const tick = () => {
      if (segmentStartRef.current === null) return;
      const elapsed = Math.floor(currentElapsedMs() / 1000);
      setSeconds(elapsed);

      // Minute chime throttled to once per elapsed minute
      const currentMinute = Math.floor(elapsed / 60);
      if (currentMinute > 0 && elapsed % 60 === 0 && currentMinute > lastChimeMinuteRef.current) {
        lastChimeMinuteRef.current = currentMinute;
        playRetentionMinuteCue(0.8, currentMinute);
      }

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [phase]);

  if (!isOpen) return null;

  const acknowledgeSafety = () => {
    platformStorage.setItem('zen_safety_ack_pushups', 'true');
    setSafetyAcked(true);
    triggerHaptic('light');
  };

  const startTest = () => {
    setPushUps(0);
    setSeconds(0);
    accumMsRef.current = 0;
    segmentStartRef.current = null;
    setPhase('holding');
    triggerHaptic('medium');
  };

  const handleIncrement = () => {
    setPushUps((prev) => prev + 1);
    triggerHaptic('light');
  };

  const finishTest = () => {
    // Record the timer accumulator's value at this exact instant — not the
    // `seconds` state, which can lag behind if rAF was throttled while the
    // app was in the background just before "Terminar" was pressed.
    const finalMs = currentElapsedMs();
    const finalSeconds = Math.floor(finalMs / 1000);
    accumMsRef.current = finalMs;
    segmentStartRef.current = null;
    setSeconds(finalSeconds);
    setPhase('finished');
    disableKeepAwake();
    playCompletionFanfare(0.8);
    triggerHaptic('success');

    recordPushUpSession({
      id: `pushup-${Date.now()}`,
      date: Date.now(),
      pushUps,
      retentionSeconds: finalSeconds,
    });
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: fondo del modal — no es un control; el diálogo se opera con sus botones reales
    // biome-ignore lint/a11y/useKeyWithClickEvents: fondo del modal — el cierre por teclado vive en el botón de cerrar del diálogo
    <div className="zoom-modal-overlay active" onClick={onClose}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: el contenido solo detiene la propagación del clic del fondo; no es un control */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: el contenido no es un control; el teclado opera los botones reales del diálogo */}
      <div
        className="zoom-modal-content glass-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 420, textAlign: 'center', position: 'relative' }}
      >
        <button
          type="button"
          onClick={onClose}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'none',
            border: 'none',
            color: 'var(--color-muted)',
            cursor: 'pointer',
          }}
        >
          <X size={20} />
        </button>

        <h3
          style={{
            margin: '0 0 0.4rem',
            fontSize: '1.25rem',
            color: 'var(--zen-warm-amber, #ff7a00)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.4rem',
          }}
        >
          <Award size={22} />
          <span>{langDict.pushUpTitle || 'Test de Flexiones en Apnea'}</span>
        </h3>

        <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', margin: '0 0 1.2rem' }}>
          {langDict.pushUpDesc ||
            'Haz 30 respiraciones profundas, suelta el aire por completo y realiza todas las flexiones posibles antes de respirar.'}
        </p>

        {!safetyAcked && (
          <div role="alert" style={{ textAlign: 'left' }}>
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
              <strong style={{ fontSize: '0.95rem' }}>
                {langDict.safetyWarningTitle || 'Aviso de salud y seguridad'}
              </strong>
            </div>
            <p
              style={{
                fontSize: '0.84rem',
                lineHeight: 1.55,
                color: 'var(--color-text, #e2e8f0)',
                margin: '0 0 1.1rem',
              }}
            >
              {langDict.safetyWarningShort ||
                'Nunca practiques apnea ni hiperventilación dentro del agua, conduciendo o de pie: podrías perder el conocimiento. Consulta a un médico antes de practicar si tienes problemas cardiovasculares, epilepsia o estás en embarazo.'}
            </p>
            <button
              type="button"
              className="start-button"
              onClick={acknowledgeSafety}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, var(--zen-warm-amber, #ff7a00), #ff9d00)',
                color: '#0a0e13',
                fontWeight: 700,
              }}
            >
              {langDict.safetyAckBtn || 'Entendido'}
            </button>
          </div>
        )}

        {safetyAcked && phase === 'idle' && (
          <div>
            <div style={{ margin: '2rem 0' }}>
              <div style={{ fontSize: '3.5rem', fontWeight: 800, color: 'var(--zen-warm-amber, #ff7a00)' }}>0</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                {langDict.pushUpCountLabel || 'Flexiones'}
              </div>
            </div>

            <button
              type="button"
              className="start-button"
              onClick={startTest}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, var(--zen-warm-amber, #ff7a00), #ff9d00)',
                color: '#0a0e13',
                fontWeight: 700,
              }}
            >
              {langDict.startPushUpBtn || 'Comenzar Test en Apnea'}
            </button>
          </div>
        )}

        {safetyAcked && phase === 'holding' && (
          <div>
            <div
              aria-live="polite"
              style={{ fontSize: '0.9rem', color: 'var(--zen-primary-cyan, #00f0ff)', marginBottom: '0.5rem' }}
            >
              {(langDict.pushUpApneaActive || 'Apnea activa: {time}').replace(
                '{time}',
                `${Math.floor(seconds / 60)}:${(seconds % 60).toString().padStart(2, '0')}`,
              )}
            </div>

            <div
              onClick={handleIncrement}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleIncrement();
                }
              }}
              style={{
                width: 180,
                height: 180,
                margin: '1rem auto',
                borderRadius: '50%',
                background: 'rgba(255, 122, 0, 0.15)',
                border: '3px solid var(--zen-warm-amber, #ff7a00)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                userSelect: 'none',
                boxShadow: '0 0 25px rgba(255, 122, 0, 0.35)',
                transition: 'transform 0.1s ease',
              }}
            >
              <div style={{ fontSize: '3.6rem', fontWeight: 900, color: '#fff' }}>{pushUps}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--zen-warm-amber, #ff7a00)', fontWeight: 600 }}>
                {langDict.pushUpTapPerRep || '¡TOCA POR CADA FLEXIÓN!'}
              </div>
            </div>

            <button
              type="button"
              className="start-button"
              onClick={finishTest}
              style={{
                width: '100%',
                marginTop: '1rem',
                background: 'var(--zen-success-green, #2ecc71)',
                color: '#fff',
                fontWeight: 700,
              }}
            >
              {langDict.recordPushUpBtn || 'Terminar y Registrar Récord'}
            </button>
          </div>
        )}

        {safetyAcked && phase === 'finished' && (
          <div>
            <div
              style={{
                padding: '1.5rem',
                borderRadius: '16px',
                background: 'rgba(46, 204, 113, 0.15)',
                border: '1px solid #2ecc71',
                margin: '1rem 0',
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.3rem' }}>🎉</div>
              <h4 style={{ margin: 0, fontSize: '1.2rem', color: '#2ecc71' }}>
                {langDict.pushUpFinishedTitle || '¡Excelente Trabajo!'}
              </h4>
              <div style={{ fontSize: '2rem', fontWeight: 800, margin: '0.5rem 0' }}>
                {(langDict.pushUpResultCount || '{count} flexiones').replace('{count}', String(pushUps))}
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-muted)' }}>
                {(langDict.pushUpApneaTime || 'Tiempo en apnea: {seconds} segundos').replace(
                  '{seconds}',
                  String(seconds),
                )}
              </div>
            </div>

            <button
              type="button"
              className="modal-btn primary"
              onClick={onClose}
              style={{
                width: '100%',
                padding: '0.8rem',
                background: 'var(--zen-warm-amber, #ff7a00)',
                color: '#0a0e13',
                fontWeight: 700,
              }}
            >
              {langDict.pushUpCloseBtn || 'Cerrar y Ver Progreso'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default PushUpModal;
