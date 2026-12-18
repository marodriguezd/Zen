// Shared duration formatting for the config screens' estimated-time line:
// «~7m» when the estimate lands on a whole minute, «~8m 30s» otherwise.
export function formatEstimatedDuration(totalSeconds: number): string {
  const rounded = Math.round(totalSeconds);
  const m = Math.floor(rounded / 60);
  const s = rounded % 60;
  return s > 0 ? `~${m}m ${s}s` : `~${m}m`;
}
