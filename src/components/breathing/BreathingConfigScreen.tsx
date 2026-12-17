import { cn } from 'cn';
import { ChevronDown, CloudRain, Play, Settings2, ShieldAlert, Square, VolumeX, Waves, Wind } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { BreathingSphere } from '../BreathingSphere';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Slider } from '../ui/slider';
import { estimateSessionTime, getConfigTimings, SAFETY_ACK_KEY } from './config';
import { useBreathingConfig } from './useBreathingConfig';

interface BreathingConfigScreenProps {
  langDict: Record<string, string>;
  onStart?: () => void;
  onShowStats?: () => void;
}

const SPEEDS = ['slow', 'standard', 'fast', 'custom'] as const;
const SPEED_KEYS: Record<string, string> = {
  slow: 'speedSlow',
  standard: 'speedStandard',
  fast: 'speedFast',
  custom: 'speedCustom',
};
const RETENTION_OPTIONS = [0, 60, 90, 120, 180];
const RECOVERY_OPTIONS = [10, 15, 20, 30];
const SOUNDSCAPES = [
  { id: 'none', icon: VolumeX },
  { id: 'rain', icon: CloudRain },
  { id: 'whitenoise', icon: Wind },
  { id: 'ocean', icon: Waves },
] as const;

function Chip({
  active,
  onClick,
  className,
  children,
}: {
  active: boolean;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-2 text-sm font-medium transition-all active:scale-95',
        active
          ? 'bg-primary text-primary-foreground'
          : 'border border-foreground/15 bg-foreground/5 text-foreground hover:bg-foreground/10',
        className,
      )}
    >
      {children}
    </button>
  );
}

function SliderGroup({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold text-foreground">{value}</span>
      </div>
      {children}
    </div>
  );
}

const detailsClass = 'group w-full rounded-3xl border border-foreground/10 bg-card/70 backdrop-blur-xl';
const summaryClass =
  'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden';

export const BreathingConfigScreen: React.FC<BreathingConfigScreenProps> = ({ langDict, onStart, onShowStats }) => {
  const { config, updateConfig } = useBreathingConfig();
  const t = (key: string) => langDict[key] ?? key;

  const [previewBreathCount, setPreviewBreathCount] = useState(1);
  const [previewSubPhase, setPreviewSubPhase] = useState<'idle' | 'inhale' | 'exhale'>('idle');
  const [testingSoundscape, setTestingSoundscape] = useState(false);
  const [safetyAcked, setSafetyAcked] = useState(() => platformStorage.getItem(SAFETY_ACK_KEY) === 'true');
  const [isTabActive, setIsTabActive] = useState(true);
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const testTrackRef = useRef('');

  const timings = getConfigTimings(config);

  useEffect(() => {
    const onTabChange = (e: Event) => {
      const detail = (e as CustomEvent<{ tab?: string }>).detail;
      if (detail?.tab) setIsTabActive(detail.tab === 'breathing');
    };
    window.addEventListener('zen-tab-change', onTabChange);
    return () => window.removeEventListener('zen-tab-change', onTabChange);
  }, []);

  useEffect(() => {
    if (!isTabActive) {
      setPreviewSubPhase('idle');
      return;
    }
    setPreviewBreathCount(1);
    setPreviewSubPhase('idle');
    let inhaleTimer: number | null = null;
    let exhaleTimer: number | null = null;
    const runCycle = (isFirst: boolean) => {
      if (!isFirst) setPreviewBreathCount((c) => c + 1);
      setPreviewSubPhase('inhale');
      inhaleTimer = window.setTimeout(() => {
        setPreviewSubPhase('exhale');
        exhaleTimer = window.setTimeout(() => runCycle(false), timings.exhale);
      }, timings.inhale);
    };
    const startTimer = window.setTimeout(() => runCycle(true), 500);
    return () => {
      clearTimeout(startTimer);
      if (inhaleTimer) clearTimeout(inhaleTimer);
      if (exhaleTimer) clearTimeout(exhaleTimer);
    };
  }, [isTabActive, timings.inhale, timings.exhale]);

  useEffect(() => {
    if (testingSoundscape && config.soundscape !== 'none') {
      if (!testAudioRef.current) {
        testAudioRef.current = new Audio();
        testAudioRef.current.loop = true;
      }
      const baseUrl = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');
      const src = `${baseUrl}assets/${config.soundscape}.mp3`;
      if (testTrackRef.current !== src) {
        testTrackRef.current = src;
        testAudioRef.current.src = src;
      }
      testAudioRef.current.volume = config.volume;
      testAudioRef.current.play().catch((e) => console.warn('Preview playback failed:', e));
    } else {
      testAudioRef.current?.pause();
    }
  }, [testingSoundscape, config.soundscape, config.volume]);

  useEffect(
    () => () => {
      testAudioRef.current?.pause();
      testAudioRef.current = null;
    },
    [],
  );

  const handleSafetyAck = () => {
    platformStorage.setItem(SAFETY_ACK_KEY, 'true');
    setSafetyAcked(true);
  };

  const handleStart = () => {
    if (!safetyAcked) return;
    setTestingSoundscape(false);
    onStart?.();
  };

  const handleReset = () => {
    updateConfig({
      speed: 'standard',
      customTime: 3.0,
      rounds: 3,
      breaths: 30,
      volume: 0.5,
      soundscape: 'none',
      targetRetentionSec: 0,
    });
    setTestingSoundscape(false);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-4 py-6">
        <div className="flex flex-col items-center gap-2">
          <BreathingSphere
            phase="breathing"
            scale={previewSubPhase === 'inhale' ? 1.3 : previewSubPhase === 'exhale' ? 0.92 : 1.0}
            durationMs={
              previewSubPhase === 'inhale' ? timings.inhale : previewSubPhase === 'exhale' ? timings.exhale : 300
            }
            easing={previewSubPhase === 'inhale' ? 'ease-out' : 'ease-in'}
            counter={previewBreathCount}
            id="previewHexagon"
            size={200}
          />
          <p className="text-sm text-muted-foreground">{t('previewLabel')}</p>
        </div>

        <div className="flex w-full gap-2" role="group" aria-label={t('speedCustom')}>
          {SPEEDS.map((s) => (
            <Chip key={s} className="flex-1" active={config.speed === s} onClick={() => updateConfig({ speed: s })}>
              {t(SPEED_KEYS[s])}
            </Chip>
          ))}
        </div>

        <Card className="w-full rounded-3xl bg-card/70 backdrop-blur-xl">
          <CardContent className="flex flex-col gap-5 pt-6">
            {config.speed === 'custom' && (
              <SliderGroup label={t('customSpeedLabel')} value={`${config.customTime.toFixed(1)}s`}>
                <Slider
                  min={1.5}
                  max={6.0}
                  step={0.1}
                  value={[config.customTime]}
                  onValueChange={([v]) => updateConfig({ customTime: v })}
                />
              </SliderGroup>
            )}
            <SliderGroup label={t('roundsLabel')} value={config.rounds === 11 ? '∞' : String(config.rounds)}>
              <Slider
                min={1}
                max={11}
                step={1}
                value={[config.rounds]}
                onValueChange={([v]) => updateConfig({ rounds: v })}
              />
            </SliderGroup>
            <SliderGroup label={t('breathsLabel')} value={String(config.breaths)}>
              <Slider
                min={5}
                max={60}
                step={5}
                value={[config.breaths]}
                onValueChange={([v]) => updateConfig({ breaths: v })}
              />
            </SliderGroup>
            <SliderGroup
              label={t('targetRetentionLabel')}
              value={config.targetRetentionSec === 0 ? t('targetRetentionFree') : `${config.targetRetentionSec}s`}
            >
              <div className="grid grid-cols-5 gap-2">
                {RETENTION_OPTIONS.map((sec) => (
                  <Chip
                    key={sec}
                    active={config.targetRetentionSec === sec}
                    onClick={() => updateConfig({ targetRetentionSec: sec })}
                  >
                    {sec === 0 ? t('targetRetentionFree') : `${sec}s`}
                  </Chip>
                ))}
              </div>
            </SliderGroup>
          </CardContent>
        </Card>

        <details className={detailsClass}>
          <summary className={summaryClass}>
            <span className="flex items-center gap-2">
              <Settings2 size={16} />
              {t('advancedSettingsLabel')}
            </span>
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-5 px-4 pb-5">
            <SliderGroup label={t('recoveryDurationLabel')} value={`${config.recoveryDurationSec || 15}s`}>
              <div className="grid grid-cols-4 gap-2">
                {RECOVERY_OPTIONS.map((sec) => (
                  <Chip
                    key={sec}
                    active={(config.recoveryDurationSec || 15) === sec}
                    onClick={() => updateConfig({ recoveryDurationSec: sec })}
                  >
                    {`${sec}s`}
                  </Chip>
                ))}
              </div>
            </SliderGroup>

            <details className="group/sound w-full rounded-2xl border border-foreground/10 bg-foreground/[0.03]">
              <summary className={summaryClass}>
                <span>
                  <span className="text-muted-foreground">{t('soundscapeLabel')}</span>{' '}
                  <span className="text-foreground">{t(`soundscape_${config.soundscape}`)}</span>
                </span>
                <ChevronDown size={16} className="transition-transform group-open/sound:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 px-3 pb-4">
                <div className="grid grid-cols-4 gap-2">
                  {SOUNDSCAPES.map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={config.soundscape === id}
                      onClick={() => {
                        updateConfig({ soundscape: id });
                        if (id === 'none') setTestingSoundscape(false);
                      }}
                      className={cn(
                        'flex flex-col items-center gap-1.5 rounded-2xl px-2 py-3 text-xs font-medium transition-all active:scale-95',
                        config.soundscape === id
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-foreground/15 bg-foreground/5 text-foreground hover:bg-foreground/10',
                      )}
                    >
                      <Icon size={20} />
                      {t(`soundscape_${id}`)}
                    </button>
                  ))}
                </div>
                {config.soundscape !== 'none' && (
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full rounded-full"
                    onClick={() => setTestingSoundscape((v) => !v)}
                  >
                    {testingSoundscape ? (
                      <>
                        <Square size={16} fill="currentColor" /> {t('stop_preview')}
                      </>
                    ) : (
                      <>
                        <Play size={16} fill="currentColor" /> {t('test_soundscape')}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </details>

            <SliderGroup label={t('volumeLabel')} value={`${Math.round(config.volume * 100)}%`}>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[Math.round(config.volume * 100)]}
                onValueChange={([v]) => updateConfig({ volume: v / 100 })}
              />
            </SliderGroup>
          </div>
        </details>

        <p className="text-sm text-muted-foreground">
          {t('estimated_time')}: <span className="font-semibold text-foreground">{estimateSessionTime(config)}</span>
        </p>

        {!safetyAcked && (
          <Card
            role="alert"
            className="w-full rounded-3xl border-tertiary/40 bg-tertiary-container/40 backdrop-blur-xl"
          >
            <CardContent className="flex flex-col gap-3 pt-6">
              <p className="flex items-center gap-2 font-semibold text-tertiary-container-foreground">
                <ShieldAlert size={20} />
                {t('safetyTitle')}
              </p>
              <p className="text-sm leading-relaxed text-foreground/85">{t('safetyText')}</p>
              <Button type="button" className="rounded-full" onClick={handleSafetyAck}>
                {t('safetyAckBtn')}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex w-full items-center gap-2">
          <Button type="button" variant="outline" className="rounded-full" onClick={handleReset}>
            {t('resetConfigBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => {
              setTestingSoundscape(false);
              onShowStats?.();
            }}
          >
            {t('statsBtn')}
          </Button>
          <Button type="button" className="flex-1 rounded-full" onClick={handleStart} disabled={!safetyAcked}>
            {t('startBtn')}
          </Button>
        </div>

        <details className={detailsClass}>
          <summary className={summaryClass}>
            <span className="flex items-center gap-2">
              <ShieldAlert size={16} />
              {t('safetyTitle')}
            </span>
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-4 pb-5 text-sm leading-relaxed text-foreground/85">{t('safetyText')}</p>
        </details>
      </div>
    </div>
  );
};
