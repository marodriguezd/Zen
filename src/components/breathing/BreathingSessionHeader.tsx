import { Button } from '../ui/button';
import { tr } from './text';
import type { BreathingSession } from './useBreathingSession';

export function BreathingSessionHeader({
  session,
  langDict,
}: {
  session: BreathingSession;
  langDict: Record<string, string>;
}) {
  const { config, phase, currentRound, currentBreath, recoverySubPhase } = session;

  let progressWidth = 0;
  if (phase !== 'idle' && phase !== 'finished') {
    const totalSteps = config.rounds * (config.breaths + 2);
    let currentStep = (currentRound - 1) * (config.breaths + 2);
    if (phase === 'breathing') {
      currentStep += currentBreath;
    } else if (phase === 'retention') {
      currentStep += config.breaths + 1;
    } else if (phase === 'recovery') {
      if (recoverySubPhase === 'inhaling') currentStep += config.breaths + 1.25;
      else if (recoverySubPhase === 'holding') currentStep += config.breaths + 1.5;
      else if (recoverySubPhase === 'exhaling') currentStep += config.breaths + 1.75;
      else currentStep += config.breaths + 1.5;
    }
    if (config.rounds !== 11) {
      progressWidth = Math.min(100, (currentStep / totalSteps) * 100);
    }
  } else if (phase === 'finished') {
    progressWidth = 100;
  }

  const inSession = phase === 'breathing' || phase === 'retention' || phase === 'recovery';

  // Config phase (1.2.2 design line): minimal Mountain header — hexagon
  // logo + tab title, no progress track or session chrome.
  if (phase === 'idle') {
    return (
      <div className="px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="zen-hex-badge">
            <img src="/assets/zen-icon.svg" alt="Zen" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">{tr(langDict, 'tabBreathing')}</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-foreground">{tr(langDict, 'appTitle')}</h1>
        {inSession && (
          <Button type="button" variant="outline" className="rounded-full" onClick={session.finishEarly}>
            {tr(langDict, 'finishBtn')}
          </Button>
        )}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-foreground/10">
        <div
          className="h-full origin-left rounded-full bg-primary will-change-transform"
          style={{ transform: `scaleX(${Math.max(0, Math.min(1, progressWidth / 100))}) translateZ(0)` }}
        />
      </div>
    </div>
  );
}
