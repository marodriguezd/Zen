import { useEffect, useRef } from 'react';
import { BreathingConfigScreen } from './BreathingConfigScreen';
import { BreathingExerciseScreen } from './BreathingExerciseScreen';
import { BreathingRecoveryScreen } from './BreathingRecoveryScreen';
import { BreathingResultsScreen } from './BreathingResultsScreen';
import { BreathingRetentionScreen } from './BreathingRetentionScreen';
import { BreathingSessionHeader } from './BreathingSessionHeader';
import { BreathingStatsScreen } from './BreathingStatsScreen';
import { dispatchBreathingSync } from './history';
import { useBreathingSession } from './useBreathingSession';

export default function BreathingApp({ langDict }: { langDict: Record<string, string> }) {
  const session = useBreathingSession();
  const { config, phase, isPlaying } = session;
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Mirror of the vendored HistoryProvider mount sync: announce the legacy
  // history once so the hub store absorbs anything not yet reconciled.
  useEffect(() => {
    dispatchBreathingSync();
  }, []);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
    }
    const audio = audioRef.current;

    if (isPlaying && config.soundscape && config.soundscape !== 'none') {
      const trackFile = config.soundscape === 'wind' ? 'whitenoise' : config.soundscape;
      const expectedSrc = `${import.meta.env.BASE_URL || '/'}assets/${trackFile}.mp3`;
      if (!audio.src?.endsWith(expectedSrc)) {
        audio.src = expectedSrc;
      }
      audio.volume = config.volume;
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }

    return () => {
      audio.pause();
    };
  }, [isPlaying, config.soundscape, config.volume]);

  return (
    <div className="flex h-full flex-col">
      <BreathingSessionHeader session={session} langDict={langDict} />
      <div className="min-h-0 flex-1">
        {phase === 'idle' && (
          <BreathingConfigScreen langDict={langDict} onStart={session.start} onShowStats={session.showStats} />
        )}
        {phase === 'breathing' && <BreathingExerciseScreen session={session} langDict={langDict} />}
        {phase === 'retention' && <BreathingRetentionScreen session={session} langDict={langDict} />}
        {phase === 'recovery' && <BreathingRecoveryScreen session={session} langDict={langDict} />}
        {phase === 'finished' && <BreathingResultsScreen session={session} langDict={langDict} />}
        {phase === 'stats' && <BreathingStatsScreen session={session} langDict={langDict} />}
      </div>
    </div>
  );
}
