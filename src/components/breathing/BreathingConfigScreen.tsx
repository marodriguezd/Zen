import {
  Check,
  ChevronDown,
  CloudRain,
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
import { ConfigDetails, configSummaryClass } from '../ConfigDetails';
import { HexagonEmblem } from '../HexagonEmblem';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Slider } from '../ui/slider';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { estimateSessionTime, SAFETY_ACK_KEY, SPEED_SETTINGS } from './config';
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
// target, recovery): reproduces the house chip grammar — deep-pair fill
// when on, translucent bordered squircle when off — over the shadcn
// primitive. The on state paints with the canonical verdigris deep pair
// tokens, not primary-container: in Mineral that container is the soft
// pastel, and the approved preview seats the active chip on the deep
// pair in both themes (the P1/F2 pattern; in the dark theme the values
// coincide, so only the light rendering moves). The off state rides
// the --zen-chip-off-* tokens: the same translucent wash in the dark
// theme, the preview's pure white with its Mineral border in light —
// the raw wash composited to a grey darker than the canvas there
// (re-audit N11).
// Radius 0.8rem ≈ 1/3 of the chip's height (capsule revocation, 21 Dec 2026).
const chipItemClass =
  'h-auto rounded-[0.8rem] corner-squircle border px-3 py-2 text-sm font-medium transition-all active:scale-95 data-[state=off]:border-[var(--zen-chip-off-border)] data-[state=off]:bg-[var(--zen-chip-off-bg)] data-[state=off]:text-foreground data-[state=off]:hover:bg-[var(--zen-chip-off-hover)] data-[state=on]:border-transparent data-[state=on]:bg-[var(--zen-verdigris-deep)] data-[state=on]:text-[var(--zen-verdigris-on)] data-[state=on]:hover:bg-[var(--zen-verdigris-hover)] aria-pressed:bg-[var(--zen-verdigris-deep)] aria-pressed:text-[var(--zen-verdigris-on)]';

// Soundscape cards: same grammar, icon over label. Radius 1.6rem ≈ 1/3 of
// the card's height — at the previous 4xl step the used radius clamped to
// half the height and the ends rendered as a capsule (revocation, 21 Dec).
const soundscapeItemClass =
  'flex h-auto flex-col items-center gap-1.5 rounded-[1.6rem] corner-squircle border px-2 py-3 text-sm font-medium transition-all active:scale-95 data-[state=off]:border-[var(--zen-chip-off-border)] data-[state=off]:bg-[var(--zen-chip-off-bg)] data-[state=off]:text-foreground data-[state=off]:hover:bg-[var(--zen-chip-off-hover)] data-[state=on]:border-transparent data-[state=on]:bg-[var(--zen-verdigris-deep)] data-[state=on]:text-[var(--zen-verdigris-on)] data-[state=on]:hover:bg-[var(--zen-verdigris-hover)] aria-pressed:bg-[var(--zen-verdigris-deep)] aria-pressed:text-[var(--zen-verdigris-on)]';

function SliderGroup({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-foreground">{label}</span>
        {/* Slider values are protagonist figures: Syne, like every
            headline figure in the house system (Neon parity pass, P4). */}
        <span className="font-heading text-[15px] font-bold tabular-nums text-primary">{value}</span>
      </div>
      {children}
    </div>
  );
}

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

  // Speed chips carry their cadence (approved preview, screen 02): the
  // seconds are the real cycle totals from SPEED_SETTINGS (inhale +
  // exhale), formatted with the app language's decimal separator —
  // never a rounded figure invented for the label.
  const cadenceFormat = new Intl.NumberFormat(config.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const speedLabel = (speed: string) => {
    const timing = SPEED_SETTINGS[speed];
    if (!timing) return t(SPEED_KEYS[speed]);
    return `${t(SPEED_KEYS[speed])} · ${cadenceFormat.format((timing.inhale + timing.exhale) / 1000)} s`;
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-5 px-2.5 py-6">
        {/* «Tu sesión» summary hero (approved preview, screen 02):
            seat #4 of the house glass, like the hub and challenge
            heroes — the amber halo bleeds behind the card and the
            card itself wears glass-hero with the specular top
            hairline, in both themes (re-audit D4: this card was left
            on the flat glass recipe when P9 seated the other two). */}
        <div className="relative w-full">
          <div
            aria-hidden="true"
            className="hero-halo-amber pointer-events-none absolute inset-x-6 inset-y-1.5 rounded-2xl"
          />
          <Card className="relative w-full rounded-3xl glass-hero shadow-[inset_0_1px_0_var(--zen-glass-hero-hairline)]">
            <CardContent className="flex items-center gap-3.5">
              {/* Plan emblem (approved preview, screen 02): the amber
                hexagon at 56px with the configured breath count inside
                and the ring complete — an emblem of the plan, not live
                progress. Shared static component: HexagonEmblem. */}
              <HexagonEmblem size={56} phase="breath" progress={100} value={String(config.breaths)} />
              <div className="flex min-w-0 flex-col gap-1.5">
                {/* Kicker in amber, as the preview draws it in both
                    themes (screen 02 / 02·L, c-amber) and the hub
                    hero already wears it since F4 — this card still
                    printed it in the verdigrís primary (re-audit
                    N11). --zen-amber carries both stops (#FFB86A /
                    #9A5510). */}
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[var(--zen-amber)] uppercase">
                  <Mountain size={14} />
                  {t('yourSessionLabel')}
                </p>
                <p className="text-base font-semibold text-foreground">{sessionSummary}</p>
                {/* Phase line in the phase code itself (breath / apnea /
                  recovery line tokens), as the preview draws it. */}
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.09em] uppercase">
                  <span style={{ color: 'var(--zen-phase-breath-line)' }}>{t('phaseBreathing')}</span>
                  <span className="text-muted-foreground/50">•</span>
                  <span style={{ color: 'var(--zen-phase-apnea-line)' }}>{t('phaseRetention')}</span>
                  <span className="text-muted-foreground/50">•</span>
                  <span style={{ color: 'var(--zen-phase-rec-line)' }}>{t('phaseRecovery')}</span>
                </p>
                <p className="text-sm text-muted-foreground">{t('previewLabel')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <ToggleGroup
          type="single"
          spacing={2}
          value={config.speed}
          onValueChange={(v) => {
            if (v) updateConfig({ speed: v });
          }}
          aria-label={t('speedCustom')}
          className="grid w-full grid-cols-2 gap-2"
        >
          {SPEEDS.map((s) => (
            <ToggleGroupItem key={s} value={s} className={chipItemClass}>
              {speedLabel(s)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {config.speed === 'custom' && (
          <div className="w-full rounded-[0.8rem] corner-squircle border border-primary/25 bg-surface-container-low px-3.5 py-3">
            <SliderGroup label={t('customSpeedLabel')} value={`${cadenceFormat.format(config.customTime)} s`}>
              <Slider
                className="slider-deep"
                min={1.5}
                max={6.0}
                step={0.1}
                value={[config.customTime]}
                onValueChange={([v]) => updateConfig({ customTime: v })}
              />
            </SliderGroup>
          </div>
        )}

        {/* Rounds + breaths share one monolith squircle block, as the
            preview draws them — not two separate glass cards. */}
        <Card className="w-full rounded-lg corner-squircle">
          <CardContent className="flex flex-col gap-5">
            <SliderGroup label={t('roundsLabel')} value={config.rounds === 11 ? '∞' : String(config.rounds)}>
              <Slider
                className="slider-deep"
                min={1}
                max={11}
                step={1}
                value={[config.rounds]}
                onValueChange={([v]) => updateConfig({ rounds: v })}
              />
            </SliderGroup>
            <SliderGroup label={t('breathsLabel')} value={String(config.breaths)}>
              <Slider
                className="slider-deep"
                min={5}
                max={60}
                step={5}
                value={[config.breaths]}
                onValueChange={([v]) => updateConfig({ breaths: v })}
              />
            </SliderGroup>
          </CardContent>
        </Card>

        {/* Apnea target (approved preview, screen 02): the preview
            draws this section bare — the label/value row and the chips
            straight on the canvas, no card around them. The glass card
            it used to wear stacked its own vertical padding with the
            content's pt-6 into the empty top band the re-audit
            measured at double the sliders block's inset (D6). */}
        <div className="w-full">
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
        </div>

        <ConfigDetails
          summary={
            <span className="flex items-center gap-2">
              <Settings2 size={16} />
              {t('advancedSettingsLabel')}
            </span>
          }
        >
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

            {/* Nested block on the same 0.8rem squircle rung as its
                sibling (the custom-speed box): at rounded-2xl its
                corner out-curved the ConfigDetails block containing
                it (re-audit N11, neighbouring radii). */}
            <details className="group/sound w-full rounded-[0.8rem] corner-squircle border border-foreground/10 bg-foreground/[0.03]">
              <summary className={configSummaryClass}>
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
                className="slider-deep"
                min={0}
                max={100}
                step={5}
                value={[Math.round(config.volume * 100)]}
                onValueChange={([v]) => updateConfig({ volume: v / 100 })}
              />
            </SliderGroup>
          </div>
        </ConfigDetails>

        <p className="text-sm text-muted-foreground">
          {t('estimated_time')}: <span className="font-semibold text-foreground">{estimateSessionTime(config)}</span>
        </p>

        {/* Safety card in the preview's seat and colours (screen 02):
            the breath-phase amber container above the action row. Same
            texts, same ack gate — only presentation and disposition
            change; it replaces the duplicated grey accordion that used
            to repeat this same warning below the start button. */}
        {!safetyAcked && (
          <Card role="alert" className="w-full rounded-lg corner-squircle border safety-amber">
            <CardContent className="flex flex-col gap-2.5">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldAlert size={20} />
                {t('safetyTitle')}
              </p>
              <p className="text-sm leading-relaxed opacity-90">{t('safetyText')}</p>
              <Button type="button" size="pill" className="self-end border safety-amber-btn" onClick={handleSafetyAck}>
                <Check size={14} /> {t('safetyAckBtn')}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="flex w-full items-center gap-2">
          <Button type="button" variant="outline" size="pill" onClick={handleReset}>
            {t('resetConfigBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="pill"
            onClick={() => {
              setTestingSoundscape(false);
              onShowStats?.();
            }}
          >
            {t('statsBtn')}
          </Button>
          <Button
            type="button"
            size="pill"
            className="flex-1 bg-[var(--zen-verdigris-deep)] text-[var(--zen-verdigris-on)] hover:bg-[var(--zen-verdigris-hover)]"
            onClick={handleStart}
            disabled={!safetyAcked}
          >
            <Play size={16} fill="currentColor" /> {t('startBtn')}
          </Button>
        </div>
      </div>
    </div>
  );
};
