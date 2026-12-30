import type React from 'react';
import { formatTimeSecondParts } from '../hooks/useZenStats';

// A duration for the display surfaces (hub metrics, Progress KPIs):
// the digits keep the surrounding Syne treatment while each unit
// drops to a small body-font sub-label, the way the approved preview
// sets the hex-slot subs — a same-size Syne «s» reads as «OS» next
// to the «0» (Neon audit A9.3 / D9). Plain-text contexts keep using
// formatTimeSeconds instead.
export const TimeFigure: React.FC<{ seconds: number }> = ({ seconds }) => (
  <>
    {formatTimeSecondParts(seconds).map((part, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts are a fixed, order-only split of one duration string
      <span key={index} className={part.unit ? 'font-sans text-[0.55em] font-semibold' : undefined}>
        {part.text}
      </span>
    ))}
  </>
);
