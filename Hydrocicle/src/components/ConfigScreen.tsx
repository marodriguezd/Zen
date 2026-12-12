import React, { useState, useEffect, useRef } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useSession } from '../contexts/SessionContext';
import { useTranslation } from '../hooks/useTranslation';
import { playTone, useTimer } from '../contexts/TimerContext';
import { formatTimeDigital } from '../utils/timeFormat';
import { BreathingSphere } from './BreathingSphere';
import { Flame, Snowflake, VolumeX, CloudRain, Waves, Wind, Square, Play, ShieldAlert, ChevronDown } from 'lucide-react';

const SAFETY_ACK_KEY = 'zen_safety_ack_cold';

export const ConfigScreen = () => {
  const { config, updateConfig } = useSettings();
  const { setPhase } = useSession();
  const { startSession } = useTimer();
  const { t } = useTranslation();

  const [testingSoundscape, setTestingSoundscape] = useState<boolean>(false);
  const [safetyAcked, setSafetyAcked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SAFETY_ACK_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const testSoundscapeRef = useRef<HTMLAudioElement | null>(null);

  // Clean up soundscape test audio on unmount
  useEffect(() => {
    return () => {
      if (testSoundscapeRef.current) {
        testSoundscapeRef.current.pause();
        testSoundscapeRef.current = null;
      }
    };
  }, []);

  // Control playback of the soundscape preview
  useEffect(() => {
    if (testingSoundscape && config.soundscape && config.soundscape !== 'none') {
      if (!testSoundscapeRef.current) {
        testSoundscapeRef.current = new Audio();
        testSoundscapeRef.current.loop = true;
      }
      const baseUrl = import.meta.env.BASE_URL || '/';
      const trackFile = config.soundscape === 'wind' ? 'whitenoise' : config.soundscape;
      const src = `${baseUrl}assets/${trackFile}.mp3`;
      if (testSoundscapeRef.current.src !== src) {
        testSoundscapeRef.current.src = src;
      }
      testSoundscapeRef.current.volume = config.volume;
      testSoundscapeRef.current.play().catch(e => console.warn("Preview playback failed:", e));
    } else {
      if (testSoundscapeRef.current) {
        testSoundscapeRef.current.pause();
      }
    }
  }, [testingSoundscape, config.soundscape, config.volume]);

  const handleSafetyAck = () => {
    try {
      localStorage.setItem(SAFETY_ACK_KEY, 'true');
    } catch {
      // Storage unavailable: acknowledging still applies to this session.
    }
    setSafetyAcked(true);
  };

  const handleStart = () => {
    if (!safetyAcked) return;
    setTestingSoundscape(false);
    startSession();
  };

  const handleResetConfig = () => {
    setTestingSoundscape(false);
    updateConfig({
      hotDuration: 120,
      coldDuration: 60,
      rounds: 1,
      volume: 0.5,
      soundscape: 'none',
      preset: 'standard'
    });
  };

  const applyPreset = (presetName: string) => {
    if (presetName === 'standard') {
      updateConfig({ preset: 'standard', hotDuration: 120, coldDuration: 60, rounds: 1 });
    } else if (presetName === 'extended') {
      updateConfig({ preset: 'extended', hotDuration: 300, coldDuration: 120, rounds: 1 });
    } else if (presetName === 'coldshock') {
      updateConfig({ preset: 'coldshock', hotDuration: 0, coldDuration: 180, rounds: 1 });
    } else {
      updateConfig({ preset: 'custom' });
    }
  };

  const getEstimatedTime = () => {
    const totalSeconds = config.rounds * (config.hotDuration + config.coldDuration);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return s > 0 ? `~${m}m ${s}s` : `~${m}m`;
  };

  const testAudioSignal = () => {
    playTone(440, 400, config.volume, 'sine');
  };

  return (
    <div id="configScreen" className="screen active">
      {/* Dynamic Visual Preview Hexagon - Cold ice crystal aesthetic */}
      <BreathingSphere
        phase="cold"
        scale={1.1}
        durationMs={1000}
        easing="cubic-bezier(0.4, 0, 0.2, 1)"
        icon={<Snowflake size={48} color="white" />}
      />
      <div className="preview-label">{t('previewLabel')}</div>

      {/* Preset Selector */}
      <div className="preset-selector" style={{ marginTop: '1rem' }}>
        <button 
          className={`preset-btn ${config.preset === 'standard' ? 'active' : ''}`}
          onClick={() => applyPreset('standard')}
        >
          <span className="preset-btn-name">{t('presetStandard')}</span>
          <span className="preset-btn-desc">2m / 1m</span>
        </button>
        <button 
          className={`preset-btn ${config.preset === 'extended' ? 'active' : ''}`}
          onClick={() => applyPreset('extended')}
        >
          <span className="preset-btn-name">{t('presetExtended')}</span>
          <span className="preset-btn-desc">5m / 2m</span>
        </button>
        <button 
          className={`preset-btn ${config.preset === 'coldshock' ? 'active' : ''}`}
          onClick={() => applyPreset('coldshock')}
        >
          <span className="preset-btn-name">{t('presetColdShock')}</span>
          <span className="preset-btn-desc">{t('presetColdShockDesc')}</span>
        </button>
        <button 
          className={`preset-btn ${config.preset === 'custom' ? 'active' : ''}`}
          onClick={() => applyPreset('custom')}
        >
          <span className="preset-btn-name">{t('presetCustom')}</span>
          <span className="preset-btn-desc">{t('presetCustomDesc')}</span>
        </button>
      </div>

      {/* Sliders */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', width: '100%', margin: '1rem 0' }}>
        
        {config.preset === 'custom' && (
          <>
            <div className="slider-group">
              <label>
                <span>{t('hotDurationLabel')}</span>
                <span>{formatTimeDigital(config.hotDuration)}</span>
              </label>
              <input 
                type="range" 
                min="0" 
                max="600" 
                step="30"
                value={config.hotDuration}
                style={{ '--slider-fill': `${Math.round((config.hotDuration / 600) * 100)}%` } as React.CSSProperties}
                onChange={(e) => updateConfig({ hotDuration: parseInt(e.target.value), preset: 'custom' })}
                className="slider"
              />
            </div>

            <div className="slider-group">
              <label>
                <span>{t('coldDurationLabel')}</span>
                <span>{formatTimeDigital(config.coldDuration)}</span>
              </label>
              <input 
                type="range" 
                min="15" 
                max="600" 
                step="15"
                value={config.coldDuration}
                style={{ '--slider-fill': `${Math.round(((config.coldDuration - 15) / (600 - 15)) * 100)}%` } as React.CSSProperties}
                onChange={(e) => updateConfig({ coldDuration: parseInt(e.target.value), preset: 'custom' })}
                className="slider"
              />
            </div>

            <div className="slider-group">
              <label>
                <span>{t('roundsLabel')}</span>
                <span>{config.rounds}</span>
              </label>
              <input 
                type="range" 
                min="1" 
                max="10" 
                step="1"
                value={config.rounds}
                style={{ '--slider-fill': `${Math.round(((config.rounds - 1) / (10 - 1)) * 100)}%` } as React.CSSProperties}
                onChange={(e) => updateConfig({ rounds: parseInt(e.target.value), preset: 'custom' })}
                className="slider"
              />
            </div>

            <div className="estimated-time-custom">
              <span className="estimated-time-label">{t('estimated_time')}</span>
              <span className="estimated-time-value">{getEstimatedTime()}</span>
            </div>
          </>
        )}

        {/* Ambient audio selection */}
        <div className="soundscape-selector-group">
          <label className="soundscape-label">{t('soundscapeLabel')}</label>
          <div className="soundscape-grid">
            <button 
              type="button"
              className={`soundscape-btn ${config.soundscape === 'none' ? 'active' : ''}`}
              onClick={() => {
                updateConfig({ soundscape: 'none' });
                setTestingSoundscape(false);
              }}
            >
              <span className="soundscape-icon"><VolumeX size={24} /></span>
              <span className="soundscape-name">{t('soundscape_none')}</span>
            </button>
            <button 
              type="button"
              className={`soundscape-btn ${config.soundscape === 'rain' ? 'active' : ''}`}
              onClick={() => updateConfig({ soundscape: 'rain' })}
            >
              <span className="soundscape-icon"><CloudRain size={24} /></span>
              <span className="soundscape-name">{t('soundscape_rain')}</span>
            </button>
            <button 
              type="button"
              className={`soundscape-btn ${config.soundscape === 'ocean' ? 'active' : ''}`}
              onClick={() => updateConfig({ soundscape: 'ocean' })}
            >
              <span className="soundscape-icon"><Waves size={24} /></span>
              <span className="soundscape-name">{t('soundscape_ocean')}</span>
            </button>
            <button 
              type="button"
              className={`soundscape-btn ${config.soundscape === 'wind' ? 'active' : ''}`}
              onClick={() => updateConfig({ soundscape: 'wind' })}
            >
              <span className="soundscape-icon"><Wind size={24} /></span>
              <span className="soundscape-name">{t('soundscape_wind')}</span>
            </button>
          </div>
          
          {config.soundscape !== 'none' && (
            <button
              type="button"
              className={`soundscape-test-btn ${testingSoundscape ? 'testing' : ''}`}
              onClick={() => setTestingSoundscape(!testingSoundscape)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            >
              {testingSoundscape ? <><Square size={16} fill="currentColor" /> {t('stop_preview')}</> : <><Play size={16} fill="currentColor" /> {t('test_soundscape')}</>}
            </button>
          )}
        </div>

        {/* Volume & test audio signal */}
        <div className="slider-group">
          <label>
            <span>{t('volumeLabel')}</span>
            <span>{Math.round(config.volume * 100)}%</span>
          </label>
          <input 
            type="range" 
            min="0" 
            max="1" 
            step="0.05"
            value={config.volume}
            style={{ '--slider-fill': `${Math.round(config.volume * 100)}%` } as React.CSSProperties}
            onChange={(e) => updateConfig({ volume: parseFloat(e.target.value) })}
            className="slider"
          />
          <button 
            type="button" 
            className="speed-btn tone-test-btn" 
            onClick={testAudioSignal}
            style={{ padding: '0.45rem 1.2rem', fontSize: '0.85rem', marginTop: '0.4rem', alignSelf: 'center' }}
          >
            {t('test_tone')}
          </button>
        </div>
      </div>

      {!safetyAcked && (
        <div className="safety-card" role="alert">
          <div className="safety-card-header">
            <ShieldAlert size={20} />
            <span>{t('safetyTitle')}</span>
          </div>
          <p className="safety-text">{t('safetyText')}</p>
          <button type="button" className="safety-ack-btn" onClick={handleSafetyAck}>
            {t('safetyAckBtn')}
          </button>
        </div>
      )}

      {/* Buttons */}
      <div className="config-buttons">
        <button className="reset-config-btn" onClick={handleResetConfig}>
          {t('resetConfigBtn')}
        </button>
        <button className="reset-config-btn" onClick={() => { setTestingSoundscape(false); setPhase('stats'); }}>
          {t('statsBtn')}
        </button>
        <button className="start-button" onClick={handleStart} disabled={!safetyAcked}>
          {t('startBtn')}
        </button>
      </div>

      <details className="safety-details">
        <summary className="safety-summary">
          <span className="safety-summary-left">
            <ShieldAlert size={16} />
            <span>{t('safetyTitle')}</span>
          </span>
          <ChevronDown size={16} className="safety-arrow" />
        </summary>
        <div className="safety-expanded-content">
          <p className="safety-text">{t('safetyText')}</p>
        </div>
      </details>
    </div>
  );
};
