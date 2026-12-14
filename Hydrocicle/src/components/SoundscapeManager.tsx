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
      // Resolve path base-relative to avoid breakage on GitHub Pages subfolder paths
      const baseUrl = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
      const trackFile = config.soundscape === 'wind' ? 'whitenoise' : config.soundscape;
      src = `${baseUrl}assets/${trackFile}.mp3`;
    }

    if (src && currentTrackRef.current !== src) {
      currentTrackRef.current = src;
      audio.src = src;
    }

    if (isPlaying && src) {
      audio.play().catch(e => console.warn("Autoplay blocked or audio missing:", e));
    } else {
      audio.pause();
    }
  }, [config.soundscape, config.volume, isPlaying]);

  return null; // Silent ambient controller
};
