import type React from 'react';
import { getActiveTranslation } from '../translations';

export type SpherePhase = 'breathing' | 'retention' | 'recovery' | 'hot' | 'cold' | 'idle';

export interface BreathingSphereProps {
  phase: SpherePhase;
  scale?: number;
  durationMs?: number;
  easing?: string;
  progress?: number; // 0 to 100 for perimeter progress ring
  isLastBreath?: boolean;
  isPulsing?: boolean;
  counter?: number | string | React.ReactNode;
  sub?: string; // small caption under the counter (the preview's hex-slot sub-label)
  icon?: React.ReactNode;
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  size?: number | string;
}

// Continuous curvature rounded hexagon (Wim Hof sacred geometry ice crystal)
// Generated mathematically with corner radii r=14 on R=86 inside a 200x200 viewBox
const ROUNDED_HEX_PATH =
  'M 87.88 21.00 Q 100.00 14.00 112.12 21.00 L 162.35 50.00 Q 174.48 57.00 174.48 71.00 L 174.48 129.00 Q 174.48 143.00 162.35 150.00 L 112.12 179.00 Q 100.00 186.00 87.88 179.00 L 37.65 150.00 Q 25.52 143.00 25.52 129.00 L 25.52 71.00 Q 25.52 57.00 37.65 50.00 Z';

// Outer concentric halo path (R=94, cr=16)
const ROUNDED_HEX_HALO_PATH =
  'M 86.75 13.50 Q 100.00 5.80 113.25 13.50 L 168.10 45.20 Q 181.40 52.90 181.40 68.30 L 181.40 131.70 Q 181.40 147.10 168.10 154.80 L 113.25 186.50 Q 100.00 194.20 86.75 186.50 L 31.90 154.80 Q 18.60 147.10 18.60 131.70 L 18.60 68.30 Q 18.60 52.90 31.90 45.20 Z';

const PHASE_THEMES: Record<
  SpherePhase,
  {
    gradId: string;
    startColor: string;
    endColor: string;
    glowColor: string;
    borderColor: string;
    // Perimeter progress ring + in-hexagon sub-label tones: the phase
    // `line` / `fg` values of the same tonal palettes (tokens.css
    // --zen-phase-*-line / --zen-phase-*-fg), with the ring track the
    // line color at the preview's low alpha. Literals for the same
    // reason as the gradient stops above: SVG paint servers cannot
    // read CSS variables.
    lineColor: string;
    trackColor: string;
    subColor: string;
  }
> = {
  // M3E tonal phase palettes (Neon pass, 29 Dec 2026): the phase color
  // semantics are Miguel's and unchanged; the values are the house tonal
  // pairs of the approved preview (same values as the --zen-phase-*
  // tokens in tokens.css — SVG stops cannot read CSS variables).
  breathing: {
    gradId: 'wimHofGradBreathing',
    startColor: '#f2a541',
    endColor: '#d46c22',
    glowColor: 'rgba(242, 165, 65, 0.45)',
    borderColor: 'rgba(255, 184, 106, 0.75)',
    lineColor: '#ffb86a',
    trackColor: 'rgba(255, 184, 106, 0.16)',
    subColor: '#ffe2bf',
  },
  retention: {
    gradId: 'wimHofGradRetention',
    startColor: '#3bc8df',
    endColor: '#1b72b4',
    glowColor: 'rgba(59, 200, 223, 0.5)',
    borderColor: 'rgba(118, 225, 242, 0.9)',
    lineColor: '#76e1f2',
    trackColor: 'rgba(118, 225, 242, 0.17)',
    subColor: '#c8f3fb',
  },
  recovery: {
    gradId: 'wimHofGradRecovery',
    startColor: '#4ec784',
    endColor: '#1d7e4a',
    glowColor: 'rgba(78, 199, 132, 0.5)',
    borderColor: 'rgba(139, 224, 174, 0.85)',
    lineColor: '#8be0ae',
    trackColor: 'rgba(139, 224, 174, 0.17)',
    subColor: '#c9f3d8',
  },
  hot: {
    gradId: 'wimHofGradHot',
    startColor: '#eb6b5e',
    endColor: '#b93b31',
    glowColor: 'rgba(235, 107, 94, 0.5)',
    borderColor: 'rgba(246, 148, 138, 0.8)',
    lineColor: '#f6948a',
    trackColor: 'rgba(246, 148, 138, 0.16)',
    subColor: '#ffd8d4',
  },
  cold: {
    gradId: 'wimHofGradCold',
    startColor: '#6caef2',
    endColor: '#2d6cb8',
    glowColor: 'rgba(108, 174, 242, 0.5)',
    borderColor: 'rgba(154, 201, 250, 0.85)',
    lineColor: '#9ac9fa',
    trackColor: 'rgba(154, 201, 250, 0.18)',
    subColor: '#d5e9ff',
  },
  idle: {
    gradId: 'wimHofGradIdle',
    startColor: '#282b38',
    endColor: '#141720',
    glowColor: 'rgba(165, 212, 139, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
    lineColor: '#9aa79b',
    trackColor: 'rgba(255, 255, 255, 0.12)',
    subColor: '#c6d1c6',
  },
};

// Last-breath overrides for the ring and sub-label (the preview's `last`
// palette: --zen-phase-last-line with its track alpha and warm sub tone).
const LAST_BREATH_LINE = '#ffd26e';
const LAST_BREATH_TRACK = 'rgba(255, 210, 110, 0.20)';
const LAST_BREATH_SUB = '#ffe8b8';

/** Rounded hexagon breathing geometry with concentric halos and perimeter progress ring. */
export const BreathingSphere: React.FC<BreathingSphereProps> = ({
  phase,
  scale = 1.0,
  durationMs = 300,
  easing = 'cubic-bezier(0.4, 0, 0.2, 1)',
  progress,
  isLastBreath = false,
  isPulsing = false,
  counter,
  sub,
  icon,
  onClick,
  ariaLabel,
  className = '',
  style = {},
  id,
  size,
}) => {
  const theme = PHASE_THEMES[phase] || PHASE_THEMES.idle;
  const isTimeCounter = typeof counter === 'string' && counter.includes(':');

  const sphereStyle: React.CSSProperties = {
    transform: `scale(${scale}) translateZ(0)`,
    transition: durationMs > 0 ? `transform ${durationMs}ms ${easing}` : 'none',
    borderRadius: 'var(--zen-radius-bubble, 50%)',
    aspectRatio: '1 / 1',
    willChange: 'transform, opacity',
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    ...(size ? { width: size, height: size } : {}),
    ...style,
  };

  const sphereClasses = [
    'breathing-sphere',
    'hexagon', // Maintained as backwards-compatible CSS alias
    `phase-${phase}`,
    isLastBreath ? 'last-breath' : '',
    isPulsing ? 'pulsing' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const clampedProgress = progress !== undefined ? Math.max(0, Math.min(100, progress)) : undefined;

  return (
    <div
      className="breathing-sphere-container hexagon-container"
      style={{
        flexDirection: 'column',
        height: 'auto',
        minHeight: '9.375rem',
        gap: phase === 'hot' || phase === 'cold' ? undefined : '2.1rem',
      }}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: botón personalizado completo — role, tabIndex y Enter/Espacio se aplican cuando hay onClick (patrón del proyecto) */}
      {/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role y aria-label son condicionales al mismo onClick; sin onClick el elemento es decorativo */}
      <div
        id={id}
        className={sphereClasses}
        style={sphereStyle}
        onClick={onClick}
        onKeyDown={
          onClick
            ? (e: React.KeyboardEvent) => {
                // Keyboard operability (Block 4, audit finding 21): when the
                // sphere is clickable it is focusable (tabIndex + role=button);
                // Enter/Space must activate it exactly like a click. Space also
                // scrolls the page by default, so it is prevented here.
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick();
                }
              }
            : undefined
        }
        role={onClick ? 'button' : undefined}
        aria-label={onClick ? ariaLabel : undefined}
        tabIndex={onClick ? 0 : undefined}
      >
        <svg
          aria-hidden="true"
          className="wimhof-hex-svg"
          viewBox="0 0 200 200"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <defs>
            <linearGradient id={theme.gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isLastBreath ? '#f4ba3b' : theme.startColor} />
              <stop offset="100%" stopColor={isLastBreath ? '#dc5828' : theme.endColor} />
            </linearGradient>

            <linearGradient id="wimHofGlassSheen" x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.45)" />
              <stop offset="35%" stopColor="rgba(255, 255, 255, 0.15)" />
              <stop offset="70%" stopColor="rgba(255, 255, 255, 0.02)" />
              <stop offset="100%" stopColor="rgba(0, 0, 0, 0.22)" />
            </linearGradient>

            <radialGradient id="wimHofInnerDepth" cx="50%" cy="50%" r="50%">
              <stop offset="60%" stopColor="rgba(0, 0, 0, 0)" />
              <stop offset="100%" stopColor="rgba(0, 0, 0, 0.28)" />
            </radialGradient>

            <filter id="wimHofHaloGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <path
            d={ROUNDED_HEX_PATH}
            transform="matrix(1.16 0 0 1.16 -16 -16)"
            fill="none"
            stroke={theme.borderColor}
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity={isLastBreath ? 0.6 : isPulsing ? 0.45 : 0.22}
            className="wimhof-ripple-outer"
          />

          <path
            d={ROUNDED_HEX_HALO_PATH}
            fill={theme.glowColor}
            opacity={isLastBreath ? 0.85 : isPulsing ? 0.7 : 0.45}
            filter="url(#wimHofHaloGlow)"
            className="wimhof-halo-ring"
          />

          <path
            d={ROUNDED_HEX_PATH}
            transform="matrix(1.08 0 0 1.08 -8 -8)"
            fill="none"
            stroke={theme.borderColor}
            strokeWidth="1.6"
            opacity={isLastBreath ? 0.75 : isPulsing ? 0.55 : 0.32}
            className="wimhof-ripple-mid"
          />

          <path
            d={ROUNDED_HEX_PATH}
            fill={`url(#${theme.gradId})`}
            stroke={theme.borderColor}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          <path d={ROUNDED_HEX_PATH} fill="url(#wimHofInnerDepth)" />

          <path d={ROUNDED_HEX_PATH} fill="url(#wimHofGlassSheen)" opacity="0.8" />

          {clampedProgress !== undefined && (
            <>
              {/* Perimeter progress ring (Neon parity, P6): the ring rides
                  the outer halo path, separated from the body like the
                  approved preview's hex-slot, and speaks the CURRENT
                  PHASE's tonal palette — track in the phase line color at
                  low alpha, arc in the full line color (last breath swaps
                  to its own line tone). The old all-phases Verdigrís arc
                  painted green over the amber body and broke the phase
                  code (audit A7). */}
              <path
                d={ROUNDED_HEX_HALO_PATH}
                pathLength="100"
                fill="none"
                stroke={isLastBreath ? LAST_BREATH_TRACK : theme.trackColor}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d={ROUNDED_HEX_HALO_PATH}
                pathLength="100"
                fill="none"
                stroke={isLastBreath ? LAST_BREATH_LINE : theme.lineColor}
                strokeWidth="4"
                strokeDasharray="100"
                strokeDashoffset={100 - clampedProgress}
                strokeLinecap="round"
                style={{
                  transition: 'stroke-dashoffset 0.25s linear',
                  filter: `drop-shadow(0 0 6px ${isLastBreath ? LAST_BREATH_LINE : theme.lineColor})`,
                }}
              />
            </>
          )}
        </svg>

        <div
          style={{
            position: 'relative',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            className={`breath-counter${isLastBreath ? ' last-breath' : ''}${isTimeCounter ? ' is-timer' : ''}`}
            style={{
              fontFamily: 'var(--zen-font-display)',
              fontWeight: 700,
              fontSize: isTimeCounter ? '2.1rem' : undefined,
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '-0.02em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textShadow: '0 2px 10px rgba(0, 0, 0, 0.5)',
            }}
          >
            {icon !== undefined ? icon : counter}
          </div>

          {sub !== undefined && (
            <div
              className="breath-sub"
              style={{
                marginTop: '0.2rem',
                fontSize: '0.95rem',
                fontWeight: 600,
                letterSpacing: '0.02em',
                color: isLastBreath ? LAST_BREATH_SUB : theme.subColor,
                textShadow: '0 1px 6px rgba(0, 0, 0, 0.5)',
              }}
            >
              {sub}
            </div>
          )}

          {(phase === 'hot' || phase === 'cold') && (
            <div
              className="sphere-phase-indicator"
              style={{
                marginTop: '0.2rem',
                fontSize: '0.64rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: 'rgba(255, 255, 255, 0.85)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontWeight: 600,
                textShadow: '0 1px 4px rgba(0, 0, 0, 0.7)',
              }}
            >
              <span>
                {phase === 'cold'
                  ? getActiveTranslation('coldPhase', 'Agua Fría')
                  : getActiveTranslation('hotPhase', 'Agua Caliente')}
              </span>
            </div>
          )}
        </div>
      </div>

      {phase !== 'hot' && phase !== 'cold' && (
        <div
          className="sphere-phase-indicator"
          style={{
            fontSize: '0.72rem',
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: 'var(--zen-text-tertiary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            fontWeight: 600,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          {/* Phase colors come from the theme tokens: the fixed dark-theme
              hexes and the white-alpha inactive tone were invisible on the
              light theme (device QA, 1.1.2 defect 6). */}
          <span
            style={{
              color: phase === 'breathing' ? 'var(--zen-warm-amber)' : 'var(--zen-text-tertiary)',
              fontWeight: phase === 'breathing' ? 800 : 500,
            }}
          >
            {getActiveTranslation('phaseBreathing', 'Respiración')}
          </span>
          <span style={{ opacity: 0.35 }}>•</span>
          <span
            style={{
              color: phase === 'retention' ? 'var(--zen-primary-cyan)' : 'var(--zen-text-tertiary)',
              fontWeight: phase === 'retention' ? 800 : 500,
            }}
          >
            {getActiveTranslation('phaseRetention', 'Apnea')}
          </span>
          <span style={{ opacity: 0.35 }}>•</span>
          <span
            style={{
              color: phase === 'recovery' ? 'var(--zen-success-green)' : 'var(--zen-text-tertiary)',
              fontWeight: phase === 'recovery' ? 800 : 500,
            }}
          >
            {getActiveTranslation('phaseRecovery', 'Recuperación')}
          </span>
        </div>
      )}
    </div>
  );
};

export default BreathingSphere;
