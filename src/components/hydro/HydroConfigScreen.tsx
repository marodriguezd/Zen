import { cn } from 'cn';
import { ChevronDown, Clock, CloudRain, Mountain, Play, ShieldAlert, Square, VolumeX, Waves, Wind } from 'lucide-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Slider } from '../ui/slider';
import { estimateHydroTime, HYDRO_PRESETS, SAFETY_ACK_KEY } from './config';
import { formatTimeDigital } from './text';
import { playTone } from './tone';
import { useHydroConfig } from './useHydroConfig';

interface HydroConfigScreenProps {
  langDict: Record<string, string>;
  onStart?: () => void;
  onShowStats?: () => void;
}

const PRESETS = [
  { id: 'standard', nameKey: 'presetStandard', desc: '2m / 1m' },
  { id: 'extended', nameKey: 'presetExtended', desc: '5m / 2m' },
  { id: 'coldshock', nameKey: 'presetColdShock', descKey: 'presetColdShockDesc' },
  { id: 'custom', nameKey: 'presetCustom', descKey: 'presetCustomDesc' },
] as const;

const SOUNDSCAPES = [
  { id: 'none', icon: VolumeX, labelKey: 'hydroSoundscapeNone' },
  { id: 'rain', icon: CloudRain, labelKey: 'soundscape_rain' },
  { id: 'ocean', icon: Waves, labelKey: 'hydroSoundscapeOcean' },
  { id: 'wind', icon: Wind, labelKey: 'soundscape_wind' },
] as const;

const cardClass = 'w-full rounded-3xl bg-card/70 backdrop-blur-xl';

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

const detailsClass = 'group w-full rounded-3xl border border-foreground/10 bg-card/70 backdrop-blur-xl';
const summaryClass =
  'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden';

export const HydroConfigScreen: React.FC<HydroConfigScreenProps> = ({ langDict, onStart, onShowStats }) => {
  const { config, updateConfig } = useHydroConfig();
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
      const trackFile = config.soundscape === 'wind' ? 'whitenoise' : config.soundscape;
      const src = `${baseUrl}assets/${trackFile}.mp3`;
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

  const applyPreset = (preset: string) => {
    const values = HYDRO_PRESETS[preset];
    updateConfig(values ? { preset, ...values } : { preset });
  };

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
    setTestingSoundscape(false);
    updateConfig({
      hotDuration: 120,
      coldDuration: 60,
      rounds: 1,
      volume: 0.5,
      soundscape: 'none',
      preset: 'standard',
    });
  };

  const activePreset = PRESETS.find((p) => p.id === config.preset) ?? PRESETS[0];
  const presetName = t(activePreset.nameKey);
  const roundsWord = config.rounds === 1 ? t('hydroRoundSingular') : t('hydroRoundsPlural');
  const summary = `${formatTimeDigital(config.hotDuration)} ${t('hotPhase')} + ${formatTimeDigital(config.coldDuration)} ${t('coldPhase')} • ${config.rounds} ${roundsWord.charAt(0).toUpperCase()}${roundsWord.slice(1)}`;
  const activeSoundscape = SOUNDSCAPES.find((s) => s.id === config.soundscape) ?? SOUNDSCAPES[0];

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-2.5 py-6">
        <header className="flex items-center gap-3">
          <div className="zen-hex-badge">
            <img src="/assets/zen-icon.svg" alt="Zen" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">{t('tabHydro')}</h1>
        </header>

        <Card className={cardClass}>
          <CardContent className="flex flex-col gap-1.5 pt-6">
            <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              <Mountain size={14} />
              {t('hydroFocusLabel')}
            </p>
            <p className="text-2xl font-bold text-foreground">{presetName}</p>
            <p className="text-sm text-muted-foreground">{summary}</p>
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardContent className="flex flex-col gap-3 pt-6">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-foreground">{t('hydroModeLabel')}</span>
              <span className="font-semibold text-primary">{presetName}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={config.preset === p.id}
                  onClick={() => applyPreset(p.id)}
                  className={cn(
                    'flex flex-col items-center gap-0.5 rounded-3xl px-3 py-3 transition-all active:scale-95',
                    config.preset === p.id
                      ? 'bg-primary-container text-primary-container-foreground'
                      : 'border border-foreground/15 bg-foreground/5 text-foreground hover:bg-foreground/10',
                  )}
                >
                  <span className="text-sm font-semibold">{t(p.nameKey)}</span>
                  <span
                    className={cn(
                      'text-xs',
                      config.preset === p.id ? 'text-primary-container-foreground/80' : 'text-muted-foreground',
                    )}
                  >
                    {'descKey' in p ? t(p.descKey) : p.desc}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {config.preset === 'custom' && (
          <>
            <Card className={cardClass}>
              <CardContent className="pt-6">
                <SliderGroup label={t('hotDurationLabel')} value={formatTimeDigital(config.hotDuration)}>
                  <Slider
                    min={0}
                    max={600}
                    step={30}
                    value={[config.hotDuration]}
                    onValueChange={([v]) => updateConfig({ hotDuration: v, preset: 'custom' })}
                  />
                </SliderGroup>
              </CardContent>
            </Card>
            <Card className={cardClass}>
              <CardContent className="pt-6">
                <SliderGroup label={t('coldDurationLabel')} value={formatTimeDigital(config.coldDuration)}>
                  <Slider
                    min={15}
                    max={600}
                    step={15}
                    value={[config.coldDuration]}
                    onValueChange={([v]) => updateConfig({ coldDuration: v, preset: 'custom' })}
                  />
                </SliderGroup>
              </CardContent>
            </Card>
            <Card className={cardClass}>
              <CardContent className="pt-6">
                <SliderGroup label={t('hydroRoundsLabel')} value={String(config.rounds)}>
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={[config.rounds]}
                    onValueChange={([v]) => updateConfig({ rounds: v, preset: 'custom' })}
                  />
                </SliderGroup>
                <div className="mt-1.5 flex justify-between text-xs text-muted-foreground">
                  <span>1</span>
                  <span>5</span>
                  <span>10</span>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        <Card className={cardClass}>
          <CardContent className="flex items-center justify-between gap-3 pt-6">
            <span className="flex items-center gap-2 text-sm text-foreground">
              <Clock size={16} className="text-primary" />
              {t('hydroEstimatedTime')}:
            </span>
            <span className="text-xl font-bold text-foreground">{estimateHydroTime(config)}</span>
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardContent className="flex flex-col gap-3 pt-6">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-foreground">{t('hydroSoundscapeLabel')}</span>
              <span className="font-semibold text-primary">{t(activeSoundscape.labelKey)}</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {SOUNDSCAPES.map(({ id, icon: Icon, labelKey }) => (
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
                      ? 'bg-primary-container text-primary-container-foreground'
                      : 'border border-foreground/15 bg-foreground/5 text-foreground hover:bg-foreground/10',
                  )}
                >
                  <Icon size={20} />
                  {t(labelKey)}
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
                    <Play size={16} fill="currentColor" /> {t('hydroTestSoundscape')}
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardContent className="pt-6">
            <SliderGroup label={t('hydroVolumeLabel')} value={`${Math.round(config.volume * 100)}%`}>
              <Slider
                min={0}
                max={100}
                step={5}
                value={[Math.round(config.volume * 100)]}
                onValueChange={([v]) => updateConfig({ volume: v / 100 })}
              />
            </SliderGroup>
          </CardContent>
        </Card>

        <Button
          type="button"
          variant="outline"
          className="self-center rounded-full"
          onClick={() => playTone(440, 400, config.volume, 'sine')}
        >
          {t('test_tone')}
        </Button>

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
              <p className="text-sm leading-relaxed text-foreground/85">{t('hydroSafetyText')}</p>
              <Button type="button" className="rounded-full" onClick={handleSafetyAck}>
                {t('hydroSafetyAckBtn')}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex w-full gap-2">
          <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={handleReset}>
            {t('resetConfigBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1 rounded-full"
            onClick={() => {
              setTestingSoundscape(false);
              onShowStats?.();
            }}
          >
            {t('hydroStatsBtn')}
          </Button>
        </div>
        <Button
          type="button"
          className="h-12 w-full rounded-full text-base font-semibold"
          onClick={handleStart}
          disabled={!safetyAcked}
        >
          <Play size={18} fill="currentColor" /> {t('hydroStartBtn')}
        </Button>

        <details className={detailsClass}>
          <summary className={summaryClass}>
            <span className="flex items-center gap-2">
              <ShieldAlert size={16} />
              {t('safetyTitle')}
            </span>
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <p className="px-4 pb-5 text-sm leading-relaxed text-foreground/85">{t('hydroSafetyText')}</p>
        </details>
      </div>
    </div>
  );
};
