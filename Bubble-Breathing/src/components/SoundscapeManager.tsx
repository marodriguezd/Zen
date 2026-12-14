import React, { useEffect, useRef } from 'react';
import { useSettings } from '../contexts/SettingsContext';
import { useSession } from '../contexts/SessionContext';

export const SoundscapeManager = () => {
  const { config } = useSettings();
  const { isPlaying } = useSession();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<string | null>(null);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
    }

    const audio = audioRef.current;
    
    audio.volume = config.volume;

    let src = '';
    if (config.soundscape && config.soundscape !== 'none') {
      const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
      const trackFile = config.soundscape === 'wind' ? 'whitenoise' : config.soundscape;
      src = `${baseUrl}assets/${trackFile}.mp3`;
    }

    if (src && currentTrackRef.current !== src) {
      currentTrackRef.current = src;
      audio.src = src;
    }

    if (isPlaying && src) {
      audio.play().catch(e => console.error("Autoplay blocked:", e));
    } else {
      audio.pause();
    }
  }, [config.soundscape, config.volume, isPlaying]);

  return null; // This component does not render any visible UI
};
