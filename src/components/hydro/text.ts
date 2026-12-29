export function tr(dict: Record<string, string>, key: string, params?: Record<string, string | number>): string {
  let text = dict[key] ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.replace(`{${name}}`, String(value));
    }
  }
  return text;
}

export function formatTime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return s > 0 ? `${seconds}s (${m}m ${s}s)` : `${seconds}s (${m}m)`;
}

// mm:ss with both fields padded, as the approved Neon preview draws every
// HydroCycle clock (08 summary, 09 live ring, 10 breakdown) and as the
// breathing formatter already renders. The vendored Hydrocicle original
// left the minutes unpadded; the padded form is the house format now.
export function formatTimeDigital(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}
