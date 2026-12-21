import {
  ChevronDown,
  CloudRain,
  Hexagon,
  Mountain,
  Play,
  Settings2,
  ShieldAlert,
  Square,
  VolumeX,
  Waves,
  Wind,
} from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Slider } from '../ui/slider';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { estimateSessionTime, SAFETY_ACK_KEY } from './config';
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

// Shared ToggleGroupItem theming for the option sets (speed, retention
// target, recovery): reproduces the house chip grammar — primary fill when
// on, translucent bordered squircle when off — over the shadcn primitive.
// Radius 0.8rem ≈ 1/3 of the chip's height (capsule revocation, 21 Dec 2026).
const chipItemClass =
  'h-auto rounded-[0.8rem] corner-squircle border px-3 py-2 text-sm font-medium transition-all active:scale-95 data-[state=off]:border-foreground/15 data-[state=off]:bg-foreground/5 data-[state=off]:text-foreground data-[state=off]:hover:bg-foreground/10 data-[state=on]:border-transparent data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground';

// Soundscape cards: same grammar, icon over label. Radius 1.6rem ≈ 1/3 of
// the card's height — at the previous 4xl step the used radius clamped to
// half the height and the ends rendered as a capsule (revocation, 21 Dec).
const soundscapeItemClass =
  'flex h-auto flex-col items-center gap-1.5 rounded-[1.6rem] corner-squircle border px-2 py-3 text-sm font-medium transition-all active:scale-95 data-[state=off]:border-foreground/15 data-[state=off]:bg-foreground/5 data-[state=off]:text-foreground data-[state=off]:hover:bg-foreground/10 data-[state=on]:border-transparent data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:hover:bg-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground';

function SliderGroup({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-foreground">{label}</span>
        <span className="font-semibold text-primary">{value}</span>
      </div>
      {children}
    </div>
  );
}

function SliderCard({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <Card className="w-full rounded-3xl bg-card/70 backdrop-blur-xl">
      <CardContent className="pt-6">
        <SliderGroup label={label} value={value}>
          {children}
        </SliderGroup>
      </CardContent>
    </Card>
  );
}

const detailsClass = 'group w-full rounded-3xl border border-foreground/10 bg-card/70 backdrop-blur-xl';
const summaryClass =
  'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden';

export const BreathingConfigScreen: React.FC<BreathingConfigScreenProps> = ({ langDict, onStart, onShowStats }) => {
  const { config, updateConfig } = useBreathingConfig();
  const t = (key: string) => langDict[key] ?? key;

  const [testingSoundscape, setTestingSoundscape] = useState(false);
  const [safetyAcked, setSafetyAcked] = useState(() => platformStorage.getItem(SAFETY_ACK_KEY) === 'true');
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const testTrackRef = useRef('');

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

  const targetSummary =
    config.targetRetentionSec === 0
      ? t('targetRetentionFree')
      : `${config.targetRetentionSec}s ${t('phaseRetention').toLowerCase()}`;
  const sessionSummary = `${config.breaths} ${t('breathsUnit')} · ${config.rounds === 11 ? '∞' : config.rounds} ${
    config.rounds === 1 ? t('roundSingular') : t('roundsPlural')
  } · ${targetSummary}`;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-2.5 py-6">
        <Card className="w-full rounded-3xl bg-card/70 backdrop-blur-xl">
          <CardContent className="flex flex-col gap-2 pt-6">
            <div className="flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                <Mountain size={14} />
                {t('yourSessionLabel')}
              </p>
              <Hexagon size={20} className="shrink-0 text-primary" />
            </div>
            <p className="text-base font-semibold text-foreground">{sessionSummary}</p>
            <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.09em] uppercase">
              <span className="font-extrabold text-primary">{t('phaseBreathing')}</span>
              <span className="text-muted-foreground/50">•</span>
              <span className="text-muted-foreground">{t('phaseRetention')}</span>
              <span className="text-muted-foreground/50">•</span>
              <span className="text-muted-foreground">{t('phaseRecovery')}</span>
            </p>
            <p className="text-sm text-muted-foreground">{t('previewLabel')}</p>
          </CardContent>
        </Card>

        <ToggleGroup
          type="single"
          spacing={2}
          value={config.speed}
          onValueChange={(v) => {
            if (v) updateConfig({ speed: v });
          }}
          aria-label={t('speedCustom')}
          className="grid w-full grid-cols-4 gap-2"
        >
          {SPEEDS.map((s) => (
            <ToggleGroupItem key={s} value={s} className={chipItemClass}>
              {t(SPEED_KEYS[s])}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {config.speed === 'custom' && (
          <SliderCard label={t('customSpeedLabel')} value={`${config.customTime.toFixed(1)}s`}>
            <Slider
              min={1.5}
              max={6.0}
              step={0.1}
              value={[config.customTime]}
              onValueChange={([v]) => updateConfig({ customTime: v })}
            />
          </SliderCard>
        )}

        <SliderCard label={t('roundsLabel')} value={config.rounds === 11 ? '∞' : String(config.rounds)}>
          <Slider
            min={1}
            max={11}
            step={1}
            value={[config.rounds]}
            onValueChange={([v]) => updateConfig({ rounds: v })}
          />
        </SliderCard>

        <SliderCard label={t('breathsLabel')} value={String(config.breaths)}>
          <Slider
            min={5}
            max={60}
            step={5}
            value={[config.breaths]}
            onValueChange={([v]) => updateConfig({ breaths: v })}
          />
        </SliderCard>

        <Card className="w-full rounded-3xl bg-card/70 backdrop-blur-xl">
          <CardContent className="pt-6">
            <SliderGroup
              label={t('targetRetentionLabel')}
              value={config.targetRetentionSec === 0 ? t('targetRetentionFree') : `${config.targetRetentionSec}s`}
            >
              <ToggleGroup
                type="single"
                spacing={2}
                value={String(config.targetRetentionSec)}
                onValueChange={(v) => {
                  if (v) updateConfig({ targetRetentionSec: Number(v) });
                }}
                aria-label={t('targetRetentionLabel')}
                className="grid w-full grid-cols-5 gap-2"
              >
                {RETENTION_OPTIONS.map((sec) => (
                  <ToggleGroupItem key={sec} value={String(sec)} className={chipItemClass}>
                    {sec === 0 ? t('targetRetentionFree') : `${sec}s`}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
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
              <ToggleGroup
                type="single"
                spacing={2}
                value={String(config.recoveryDurationSec || 15)}
                onValueChange={(v) => {
                  if (v) updateConfig({ recoveryDurationSec: Number(v) });
                }}
                aria-label={t('recoveryDurationLabel')}
                className="grid w-full grid-cols-4 gap-2"
              >
                {RECOVERY_OPTIONS.map((sec) => (
                  <ToggleGroupItem key={sec} value={String(sec)} className={chipItemClass}>
                    {`${sec}s`}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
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
                <ToggleGroup
                  type="single"
                  spacing={2}
                  value={config.soundscape}
                  onValueChange={(v) => {
                    if (!v) return;
                    updateConfig({ soundscape: v });
                    if (v === 'none') setTestingSoundscape(false);
                  }}
                  aria-label={t('soundscapeLabel')}
                  className="grid w-full grid-cols-4 gap-2"
                >
                  {SOUNDSCAPES.map(({ id, icon: Icon }) => (
                    <ToggleGroupItem key={id} value={id} className={soundscapeItemClass}>
                      <Icon size={20} style={{ width: 20, height: 20 }} />
                      {t(`soundscape_${id}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                {config.soundscape !== 'none' && (
                  <Button
                    type="button"
                    variant="outline"
                    size="pill"
                    className="w-full"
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
              <Button type="button" size="pill" onClick={handleSafetyAck}>
                {t('safetyAckBtn')}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex w-full items-center gap-2">
          <Button type="button" variant="outline" size="pill" className="flex-1" onClick={handleReset}>
            {t('resetConfigBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="pill"
            className="flex-1"
            onClick={() => {
              setTestingSoundscape(false);
              onShowStats?.();
            }}
          >
            {t('statsBtn')}
          </Button>
        </div>

        <Button type="button" size="cta" className="w-full" onClick={handleStart} disabled={!safetyAcked}>
          <Play size={18} fill="currentColor" /> {t('startBtn')}
        </Button>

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
