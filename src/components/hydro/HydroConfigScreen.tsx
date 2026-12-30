import { Check, Flame, Mountain, Play, ShieldAlert, Snowflake } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { platformStorage } from '../../platform/storage';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Slider } from '../ui/slider';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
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

const cardClass = 'w-full rounded-3xl glass';

function SliderGroup({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <span className="text-foreground">{label}</span>
        {/* Slider values are protagonist figures: Syne, like every
            headline figure in the house system (Neon parity pass, P4 —
            replicated here by F3). */}
        <span className="font-heading text-[15px] font-bold tabular-nums text-primary">{value}</span>
      </div>
      {children}
    </div>
  );
}

export const HydroConfigScreen: React.FC<HydroConfigScreenProps> = ({ langDict, onStart, onShowStats }) => {
  const { config, updateConfig } = useHydroConfig();
  const t = (key: string) => langDict[key] ?? key;

  const [safetyAcked, setSafetyAcked] = useState(() => platformStorage.getItem(SAFETY_ACK_KEY) === 'true');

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
    onStart?.();
  };

  const handleReset = () => {
    updateConfig({
      hotDuration: 120,
      coldDuration: 60,
      rounds: 1,
      volume: 0.5,
      preset: 'standard',
    });
  };

  const activePreset = PRESETS.find((p) => p.id === config.preset) ?? PRESETS[0];
  const presetName = t(activePreset.nameKey);
  const roundsWord = config.rounds === 1 ? t('hydroRoundSingular') : t('hydroRoundsPlural');
  const summary = `${formatTimeDigital(config.hotDuration)} ${t('hotPhase')} + ${formatTimeDigital(config.coldDuration)} ${t('coldPhase')} • ${config.rounds} ${roundsWord.charAt(0).toUpperCase()}${roundsWord.slice(1)}`;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-2.5 py-6">
        <header className="flex items-center gap-3">
          <div className="zen-hex-badge">
            <img src="/assets/zen-icon.svg" alt="Zen" />
          </div>
          {/* Screen title in Syne, the sister config screen's exact
              pattern (BreathingSessionHeader idle branch) — this screen
              still computed in Inter (re-audit D3). */}
          <h1 className="font-heading text-[1.35rem] font-bold text-foreground">{t('tabHydro')}</h1>
        </header>

        <Card className={cardClass}>
          <CardContent className="flex flex-col gap-1.5 pt-6">
            <div className="flex items-center justify-between gap-3">
              {/* Focus kicker in the cold phase code, as the preview
                  draws it (screen 08) — not the verdigrís primary. */}
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[var(--zen-phase-cold-line)] uppercase">
                <Mountain size={14} />
                {t('hydroFocusLabel')}
              </p>
              {/* Hot + cold badge from the preview (screen 08): the
                  app's Lucide pair on the cold container, where the
                  mock draws its emoji glyphs. */}
              <span className="flex items-center gap-1 rounded-[0.5rem] corner-squircle border border-[color-mix(in_srgb,var(--zen-phase-cold-1)_34%,transparent)] bg-[var(--zen-phase-cold-bg)] px-1.5 py-0.5 text-[var(--zen-phase-cold-fg)]">
                <Flame size={12} style={{ color: 'var(--zen-phase-hot-line)' }} />
                <span className="text-[10px] font-bold">+</span>
                <Snowflake size={12} style={{ color: 'var(--zen-phase-cold-line)' }} />
              </span>
            </div>
            <p className="font-heading text-2xl font-bold text-foreground">{presetName}</p>
            <p className="text-sm text-muted-foreground">{summary}</p>
            {/* Proportional thermal bar (preview, screen 08): the hot
                and cold segments share the bar in the exact proportion
                of the configured durations, painted with the phase
                gradient stops. A zero hot leg (cold-shock preset)
                leaves the cold segment the whole bar. */}
            {(config.hotDuration > 0 || config.coldDuration > 0) && (
              <div className="mt-1 flex h-1.5 gap-1" aria-hidden="true">
                {config.hotDuration > 0 && (
                  <div
                    className="rounded-[4px]"
                    style={{
                      flex: config.hotDuration,
                      background: 'linear-gradient(90deg, var(--zen-phase-hot-1), var(--zen-phase-hot-2))',
                    }}
                  />
                )}
                {config.coldDuration > 0 && (
                  <div
                    className="rounded-[4px]"
                    style={{
                      flex: config.coldDuration,
                      background: 'linear-gradient(90deg, var(--zen-phase-cold-1), var(--zen-phase-cold-2))',
                    }}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className={cardClass}>
          <CardContent className="flex flex-col gap-3 pt-6">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-foreground">{t('hydroModeLabel')}</span>
              <span className="font-semibold text-[var(--zen-phase-cold-line)]">{presetName}</span>
            </div>
            <ToggleGroup
              type="single"
              spacing={2}
              value={config.preset}
              onValueChange={(v) => {
                if (v) applyPreset(v);
              }}
              aria-label={t('hydroModeLabel')}
              className="grid w-full grid-cols-2 gap-2"
            >
              {PRESETS.map((p) => (
                <ToggleGroupItem
                  key={p.id}
                  value={p.id}
                  // The active preset sits on the cold (glacier)
                  // container of the preview (screen 08), not the
                  // verdigrís primary container (re-audit D3): cold
                  // container bg, cold fg, and a border of the cold
                  // gradient stop at the preview's 48%.
                  className="flex h-auto w-full flex-col items-center gap-0.5 rounded-[1.35rem] corner-squircle border px-3 py-3 font-normal transition-all active:scale-95 data-[state=off]:border-foreground/15 data-[state=off]:bg-foreground/5 data-[state=off]:text-foreground data-[state=off]:hover:bg-foreground/10 data-[state=on]:border-[color-mix(in_srgb,var(--zen-phase-cold-1)_48%,transparent)] data-[state=on]:bg-[var(--zen-phase-cold-bg)] data-[state=on]:text-[var(--zen-phase-cold-fg)] data-[state=on]:hover:bg-[var(--zen-phase-cold-bg)]"
                >
                  <span className="text-sm font-semibold">{t(p.nameKey)}</span>
                  <span className="text-xs text-muted-foreground group-data-[state=on]/toggle:text-[var(--zen-phase-cold-line)]">
                    {'descKey' in p ? t(p.descKey) : p.desc}
                  </span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </CardContent>
        </Card>

        {config.preset === 'custom' && (
          <>
            <Card className={cardClass}>
              <CardContent className="pt-6">
                <SliderGroup label={t('hotDurationLabel')} value={formatTimeDigital(config.hotDuration)}>
                  <Slider
                    className="slider-deep"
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
                    className="slider-deep"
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
                    className="slider-deep"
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
          <CardContent className="pt-6">
            <SliderGroup label={t('hydroVolumeLabel')} value={`${Math.round(config.volume * 100)}%`}>
              <Slider
                className="slider-deep"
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
          size="pill"
          className="self-center"
          onClick={() => playTone(440, 400, config.volume, 'sine')}
        >
          {t('test_tone')}
        </Button>

        <p className="self-center text-sm text-muted-foreground">
          {t('estimated_time')}: <span className="font-semibold text-foreground">{estimateHydroTime(config)}</span>
        </p>

        {/* Safety card in the preview's seat and colours (screen 08):
            the amber container above the action row, replicating the
            P4 card of the sister screen. Same texts, same ack gate —
            only presentation and disposition change; it replaces the
            grey capsule accordion that used to repeat this same
            warning below the start button. */}
        {!safetyAcked && (
          <Card role="alert" className="w-full rounded-lg corner-squircle border safety-amber">
            <CardContent className="flex flex-col gap-2.5 pt-6">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldAlert size={20} />
                {t('safetyTitle')}
              </p>
              <p className="text-sm leading-relaxed opacity-90">{t('hydroSafetyText')}</p>
              <Button type="button" size="pill" className="self-end border safety-amber-btn" onClick={handleSafetyAck}>
                <Check size={14} /> {t('hydroSafetyAckBtn')}
              </Button>
            </CardContent>
          </Card>
        )}

        {/* One action row, as the preview draws it (screen 08) and
            the sister screen's P4 pass left it: Reset · Stats ·
            Start (flex-1, deep pair). */}
        <div className="flex w-full items-center gap-2">
          <Button type="button" variant="outline" size="pill" onClick={handleReset}>
            {t('resetConfigBtn')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="pill"
            onClick={() => {
              onShowStats?.();
            }}
          >
            {t('hydroStatsBtn')}
          </Button>
          <Button
            type="button"
            size="pill"
            className="flex-1 bg-primary-container text-primary-container-foreground hover:bg-[var(--zen-verdigris-hover)]"
            onClick={handleStart}
            disabled={!safetyAcked}
          >
            <Play size={16} fill="currentColor" /> {t('hydroStartBtn')}
          </Button>
        </div>
      </div>
    </div>
  );
};
