import { ChevronDown } from 'lucide-react';
import type React from 'react';

// Collapsible section shared by the two module config screens (breathing
// and hydro): a native <details> wearing the house glass-card surface, with
// a summary row whose chevron rotates when the section opens. The class
// strings live only here — both screens used to duplicate them verbatim.
// The summary class is also exported for nested <details> with their own
// surface and named group (the soundscape picker inside advanced settings).
export const configDetailsClass = 'group w-full rounded-3xl border border-foreground/10 bg-card/70 backdrop-blur-xl';
export const configSummaryClass =
  'flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden';

export function ConfigDetails({ summary, children }: { summary: React.ReactNode; children: React.ReactNode }) {
  return (
    <details className={configDetailsClass}>
      <summary className={configSummaryClass}>
        {summary}
        <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
      </summary>
      {children}
    </details>
  );
}
