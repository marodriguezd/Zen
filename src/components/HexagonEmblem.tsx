import { useId } from 'react';

export type HexagonEmblemPhase = 'breath' | 'last' | 'apnea' | 'recovery' | 'cold';

export interface HexagonEmblemProps {
  /** Rendered width/height in px (the SVG scales from its 220 viewBox). */
  size: number;
  phase?: HexagonEmblemPhase;
  /** Perimeter ring progress, 0–100. Omit for no ring. */
  progress?: number;
  /** Protagonist figure in Syne (breath count, timer, «60s»…). */
  value?: string;
  /** Small caption under the figure («resp.», «de 30»…). */
  sub?: string;
  className?: string;
}

// Static hex-slot emblem from the approved Neon preview: a rounded
// hexagon body in the phase's tonal gradient, a perimeter progress ring
// (hexagonal, never a circle) and the Syne figure inside. This is the
// presentational counterpart of BreathingSphere — that one is the live,
// animated session visual; this one serves the static slots the preview
// draws (hub hero, «Tu sesión», challenge hero, results). No animation,
// no state: the same props always render the same emblem.
//
// The phase values mirror the canonical tokens in src/styles/tokens.css
// (--zen-phase-*-1/-2 gradients, --zen-phase-*-line ring, and the
// preview's near-white figure tones) — SVG stops and text fills cannot
// read CSS variables, the same constraint BreathingSphere documents.
const EMBLEM_PALETTES: Record<HexagonEmblemPhase, { c1: string; c2: string; rim: string; text: string; sub: string }> =
  {
    breath: { c1: '#f2a541', c2: '#d46c22', rim: '#ffb86a', text: '#fffbf5', sub: '#ffe4c2' },
    last: { c1: '#f4ba3b', c2: '#dc5828', rim: '#ffd26e', text: '#fffdf7', sub: '#ffe8b8' },
    apnea: { c1: '#3bc8df', c2: '#1b72b4', rim: '#76e1f2', text: '#f4fdff', sub: '#ccf4fb' },
    recovery: { c1: '#4ec784', c2: '#1d7e4a', rim: '#8be0ae', text: '#f5fff8', sub: '#cef5dc' },
    cold: { c1: '#6caef2', c2: '#2d6cb8', rim: '#9ac9fa', text: '#f4f9ff', sub: '#d5e9ff' },
  };

// Pointy-top hexagon with quadratic corners, ported from the preview's
// roundedHexPath (corner ratio 0.24 of the radius).
function roundedHexPath(cx: number, cy: number, r: number, cornerRatio = 0.24): string {
  const verts: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const a = ((-90 + i * 60) * Math.PI) / 180;
    verts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  const cmds: string[] = [];
  for (let i = 0; i < 6; i++) {
    const prev = verts[(i + 5) % 6];
    const curr = verts[i];
    const next = verts[(i + 1) % 6];
    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);
    const d = r * cornerRatio;
    const pIn: [number, number] = [curr[0] + (v1x / l1) * d, curr[1] + (v1y / l1) * d];
    const pOut: [number, number] = [curr[0] + (v2x / l2) * d, curr[1] + (v2y / l2) * d];
    cmds.push(`${i === 0 ? 'M' : 'L'} ${pIn[0].toFixed(2)} ${pIn[1].toFixed(2)}`);
    cmds.push(`Q ${curr[0].toFixed(2)} ${curr[1].toFixed(2)} ${pOut[0].toFixed(2)} ${pOut[1].toFixed(2)}`);
  }
  cmds.push('Z');
  return cmds.join(' ');
}

const CX = 110;
const CY = 110;

export function HexagonEmblem({ size, phase = 'breath', progress, value, sub, className }: HexagonEmblemProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const palette = EMBLEM_PALETTES[phase];
  const fillId = `hexfill-${uid}`;
  const haloId = `hexhalo-${uid}`;
  const sheenId = `hexsheen-${uid}`;
  const pct = progress !== undefined ? Math.max(0, Math.min(100, progress)) : undefined;
  const trackD = roundedHexPath(CX, CY, 94);
  const bodyD = roundedHexPath(CX, CY, 78);
  // Figure size follows the preview's rule: clocks smaller, long strings
  // smaller, small emblems relatively larger.
  const isClock = typeof value === 'string' && value.includes(':');
  const isLong = typeof value === 'string' && value.length >= 4;
  const baseFontSize = isClock ? 44 : isLong ? 38 : size < 65 ? 58 : 54;
  // Fit cap (audit D5): Syne ExtraBold digits advance ≈1em each, so from
  // three glyphs up the figure outgrows the body — flat-to-flat ≈135
  // units, inner rim ≈123 — and spills over the bevel: «30s» at 58
  // measures ≈166 units inside the 52px challenge emblem. Cap the size
  // so the widest expected figure stays within ≈118 units and breathes;
  // one- and two-glyph figures keep the preview's sizes untouched (the
  // 92/126 hub hero and the 56 «Tu sesión» emblem render as before).
  const glyphs = typeof value === 'string' ? value.length : 0;
  const fitCap = glyphs >= 3 ? Math.floor(118 / glyphs) : Number.POSITIVE_INFINITY;
  const fontSize = Math.min(baseFontSize, fitCap);

  return (
    <svg
      viewBox="0 0 220 220"
      width={size}
      height={size}
      className={className}
      style={{ display: 'block', flexShrink: 0 }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={fillId} x1="18%" y1="10%" x2="82%" y2="92%">
          <stop offset="0%" stopColor={palette.c1} />
          <stop offset="100%" stopColor={palette.c2} />
        </linearGradient>
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.c1} stopOpacity="0.26" />
          <stop offset="68%" stopColor={palette.c1} stopOpacity="0.06" />
          <stop offset="100%" stopColor={palette.c1} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={sheenId} cx="38%" cy="26%" r="62%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={CX} cy={CY} r="106" fill={`url(#${haloId})`} />

      {pct !== undefined && <path d={trackD} fill="none" stroke={palette.rim} strokeOpacity="0.16" strokeWidth="7.5" />}
      {pct !== undefined && pct > 0 && (
        <path
          d={trackD}
          fill="none"
          stroke={palette.rim}
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="100"
          strokeDasharray={`${pct} 100`}
        />
      )}

      <path d={bodyD} fill={`url(#${fillId})`} />
      <path d={bodyD} fill={`url(#${sheenId})`} />
      <path d={roundedHexPath(CX, CY, 71)} fill="none" stroke="#ffffff" strokeOpacity="0.26" strokeWidth="1.4" />

      {value ? (
        <>
          <text
            x={CX}
            y={sub ? CY + 8 : CY + fontSize * 0.34}
            textAnchor="middle"
            fill={palette.text}
            style={{
              fontFamily: 'var(--zen-font-display)',
              fontWeight: 800,
              fontSize,
              letterSpacing: '-0.03em',
            }}
          >
            {value}
          </text>
          {sub && (
            <text
              x={CX}
              y={CY + 32}
              textAnchor="middle"
              fill={palette.sub}
              style={{
                fontFamily: 'var(--zen-font-family)',
                fontWeight: 600,
                fontSize: 15,
                letterSpacing: '0.02em',
              }}
            >
              {sub}
            </text>
          )}
        </>
      ) : (
        <path d={roundedHexPath(CX, CY, 34)} fill="none" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.4" />
      )}
    </svg>
  );
}

export default HexagonEmblem;
