import { Button } from '../ui/button';
import { tr } from './text';
import type { HydroSession } from './useHydroSession';

export function HydroSessionHeader({ session, langDict }: { session: HydroSession; langDict: Record<string, string> }) {
  const { config, phase, currentRound, timeLeft } = session;

  let progressWidth = 0;
  if (phase === 'hot' || phase === 'cold') {
    const totalSessionTime = config.rounds * (config.hotDuration + config.coldDuration);
    if (totalSessionTime > 0) {
      let elapsed = (currentRound - 1) * (config.hotDuration + config.coldDuration);
      if (phase === 'hot') {
        elapsed += Math.max(0, config.hotDuration - timeLeft);
      } else {
        elapsed += config.hotDuration + Math.max(0, config.coldDuration - timeLeft);
      }
      progressWidth = Math.min(100, (elapsed / totalSessionTime) * 100);
    }
  } else if (phase === 'finished') {
    progressWidth = 100;
  }

  const inSession = phase === 'hot' || phase === 'cold';

  return (
    <div className="px-4 pt-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold text-foreground">{tr(langDict, 'hydroAppTitle')}</h1>
        {inSession && (
          <Button type="button" variant="outline" className="rounded-full" onClick={session.finishEarly}>
            {tr(langDict, 'hydroFinishBtn')}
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
