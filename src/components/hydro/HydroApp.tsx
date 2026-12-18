import { useEffect } from 'react';
import { dispatchHydroSync } from './history';
import { HydroConfigScreen } from './HydroConfigScreen';
import { HydroResultsScreen } from './HydroResultsScreen';
import { HydroShowerScreen } from './HydroShowerScreen';
import { HydroStatsScreen } from './HydroStatsScreen';
import { useHydroSession } from './useHydroSession';

export default function HydroApp({
  langDict,
  onExitRequest,
}: {
  langDict: Record<string, string>;
  onExitRequest: () => void;
}) {
  const session = useHydroSession();
  const { phase } = session;

  // Mirror of the vendored HistoryProvider mount sync: announce the legacy
  // history once so the hub store absorbs anything not yet reconciled.
  useEffect(() => {
    dispatchHydroSync();
  }, []);

  // Immersive shell signal (1.2.2): while a live phase runs, the shell
  // hides the nav capsule/rail. Derived from the phase the session hook
  // already holds; the unmount cleanup guarantees the nav cannot stick
  // hidden if this module ever unmounts mid-session.
  useEffect(() => {
    const active = phase === 'hot' || phase === 'cold';
    window.dispatchEvent(new CustomEvent('zen-session-active', { detail: { active } }));
  }, [phase]);

  useEffect(() => {
    return () => {
      window.dispatchEvent(new CustomEvent('zen-session-active', { detail: { active: false } }));
    };
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1">
        {phase === 'idle' && (
          <HydroConfigScreen langDict={langDict} onStart={session.start} onShowStats={session.showStats} />
        )}
        {(phase === 'hot' || phase === 'cold') && (
          <HydroShowerScreen session={session} langDict={langDict} onExitRequest={onExitRequest} />
        )}
        {phase === 'finished' && <HydroResultsScreen session={session} langDict={langDict} />}
        {phase === 'stats' && <HydroStatsScreen session={session} langDict={langDict} />}
      </div>
    </div>
  );
}
