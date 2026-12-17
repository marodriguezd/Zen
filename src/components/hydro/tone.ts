// The vendored TimerContext tone recipe, kept identical (frequency,
// duration, 2x gain with exponential decay) so every cue the cold
// module plays — the config test tone now, the session beeps in the
// session piece — sounds exactly like the vendored app's.
let audioCtx: AudioContext | null = null;

export function playTone(frequency: number, durationMs: number, volume: number, type: OscillatorType = 'sine'): void {
  if (volume === 0) return;
  try {
    if (!audioCtx) {
      const AudioCtxClass =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audioCtx = new AudioCtxClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;

    gainNode.gain.setValueAtTime(volume * 2, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    oscillator.start();
    oscillator.stop(audioCtx.currentTime + durationMs / 1000);
  } catch (e) {
    console.warn('Audio not available:', e);
  }
}
