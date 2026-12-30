import { Award, ShieldAlert } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { platformStorage } from '../platform/storage';
import { disableKeepAwake, enableKeepAwake, triggerHaptic } from '../services/nativeService';
import { playCompletionFanfare, playRetentionMinuteCue } from '../services/zenAudioService';
import { recordPushUpSession } from '../services/zenStore';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';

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
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="rounded-3xl glass-overlay p-6 text-center sm:max-w-[420px]"
        // The legacy modal never closed on Escape (measured: no handler);
        // only the backdrop area and the close controls did. Radix would
        // add Escape-to-close, so it is explicitly kept off.
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogTitle className="flex items-center justify-center gap-2 font-heading text-xl font-semibold text-tertiary">
          <Award size={22} />
          <span>{langDict.pushUpTitle || 'Test de Flexiones en Apnea'}</span>
        </DialogTitle>

        <DialogDescription>
          {langDict.pushUpDesc ||
            'Haz 30 respiraciones profundas, suelta el aire por completo y realiza todas las flexiones posibles antes de respirar.'}
        </DialogDescription>

        {!safetyAcked && (
          <div role="alert" className="text-left">
            <div className="mb-4 rounded-[0.7rem] corner-squircle border safety-amber p-3.5">
              <div className="mb-2 flex items-center gap-2">
                <ShieldAlert size={20} className="shrink-0" />
                <strong className="text-[0.95rem]">
                  {langDict.safetyWarningTitle || 'Aviso de salud y seguridad'}
                </strong>
              </div>
              <p className="text-[0.84rem] leading-relaxed">
                {langDict.safetyWarningShort ||
                  'Nunca practiques apnea ni hiperventilación dentro del agua, conduciendo o de pie: podrías perder el conocimiento. Consulta a un médico antes de practicar si tienes problemas cardiovasculares, epilepsia o estás en embarazo.'}
              </p>
            </div>
            <Button
              type="button"
              size="lg-bold"
              className="w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
              onClick={acknowledgeSafety}
            >
              {langDict.safetyAckBtn || 'Entendido'}
            </Button>
          </div>
        )}

        {safetyAcked && phase === 'idle' && (
          <div>
            <div className="my-8">
              <div className="font-heading text-[3.5rem] leading-none font-extrabold text-tertiary">0</div>
              <div className="mt-2 text-[0.85rem] text-muted-foreground">
                {langDict.pushUpCountLabel || 'Flexiones'}
              </div>
            </div>

            <Button
              type="button"
              size="lg-bold"
              className="w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
              onClick={startTest}
            >
              {langDict.startPushUpBtn || 'Comenzar Test en Apnea'}
            </Button>
          </div>
        )}

        {safetyAcked && phase === 'holding' && (
          <div>
            <div aria-live="polite" className="mb-2 text-[0.9rem] text-secondary">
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
              className="mx-auto my-4 flex size-[180px] cursor-pointer flex-col items-center justify-center rounded-[60px] corner-squircle border-[3px] border-tertiary bg-tertiary/15 shadow-[0_0_25px_color-mix(in_srgb,var(--tertiary)_35%,transparent)] transition-transform duration-100 select-none"
            >
              <div className="font-heading text-[3.6rem] leading-none font-black text-foreground">{pushUps}</div>
              <div className="text-[0.75rem] font-semibold text-tertiary">
                {langDict.pushUpTapPerRep || '¡TOCA POR CADA FLEXIÓN!'}
              </div>
            </div>

            <Button
              type="button"
              size="lg-bold"
              className="mt-4 w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
              onClick={finishTest}
            >
              {langDict.recordPushUpBtn || 'Terminar y Registrar Récord'}
            </Button>
          </div>
        )}

        {safetyAcked && phase === 'finished' && (
          <div>
            <div className="my-4 rounded-2xl border border-primary bg-primary/15 p-6">
              <div className="mb-1 text-[2rem]">🎉</div>
              <h4 className="text-[1.2rem] font-semibold text-primary">
                {langDict.pushUpFinishedTitle || '¡Excelente Trabajo!'}
              </h4>
              <div className="my-2 text-[2rem] leading-tight font-extrabold">
                {(langDict.pushUpResultCount || '{count} flexiones').replace('{count}', String(pushUps))}
              </div>
              <div className="text-[0.85rem] text-muted-foreground">
                {(langDict.pushUpApneaTime || 'Tiempo en apnea: {seconds} segundos').replace(
                  '{seconds}',
                  String(seconds),
                )}
              </div>
            </div>

            <Button
              type="button"
              size="lg-bold"
              className="w-full bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
              onClick={onClose}
            >
              {langDict.pushUpCloseBtn || 'Cerrar y Ver Progreso'}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PushUpModal;
